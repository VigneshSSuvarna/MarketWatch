const Commodity = require('../models/Commodity');
const DeletedCommodity = require('../models/DeletedCommodity');
const Notification = require('../models/Notification');
const { evaluateAllActiveAlerts } = require('./alertEvaluator');
const { resolveCommodityImage } = require('./commodityImageResolver');
const { inferCategory } = require('../utils/commodityCategories');
const {
  resolveAllowedCity,
  filterAllowedMarkets,
  filterAllowedHistory,
} = require('../config/cities');

const toDayKey = (dateVal) => new Date(dateVal).toISOString().slice(0, 10);

const calcDeltaPercent = (current, previous) => {
  if (!previous || Number(previous) === 0) return 0;
  return Number((((Number(current) - Number(previous)) / Number(previous)) * 100).toFixed(2));
};

const summarizeCommodity = (doc, selectedMarketFilter = '') => {
  const markets = filterAllowedMarkets(doc.markets);
  const history = filterAllowedHistory(doc.history);

  const normalizedMarket = String(selectedMarketFilter || '').trim().toLowerCase();
  const activeMarket =
    (normalizedMarket &&
      markets.find((m) => String(m.marketName || '').toLowerCase() === normalizedMarket)) ||
    markets[0] ||
    null;

  const sortedHistory = [...history].sort((a, b) => new Date(a.date) - new Date(b.date));
  const latestHist = sortedHistory.length > 0 ? sortedHistory[sortedHistory.length - 1] : null;
  const prevHist = sortedHistory.length > 1 ? sortedHistory[sortedHistory.length - 2] : null;

  const currentPrice = activeMarket
    ? Number(activeMarket.currentPrice)
    : latestHist
      ? Number(latestHist.modalPrice)
      : 0;

  const previousPrice =
    activeMarket && Number(activeMarket.previousPrice) > 0
      ? Number(activeMarket.previousPrice)
      : prevHist
        ? Number(prevHist.modalPrice)
        : currentPrice;

  const periodHighs = [
    ...markets.map((m) => Number(m.maxPrice || m.currentPrice || 0)),
    ...history.map((h) => Number(h.maxPrice || h.modalPrice || 0)),
  ].filter((v) => v > 0);

  const periodLows = [
    ...markets.map((m) => Number(m.minPrice || m.currentPrice || 0)),
    ...history.map((h) => Number(h.minPrice || h.modalPrice || 0)),
  ].filter((v) => v > 0);

  return {
    _id: doc._id,
    name: doc.name,
    category: doc.category,
    unit: doc.unit,
    imageUrl: doc.imageUrl || '',
    activeMarket: activeMarket ? activeMarket.marketName : null,
    currentPrice,
    previousPrice,
    periodHigh: periodHighs.length > 0 ? Math.max(...periodHighs) : currentPrice,
    periodLow: periodLows.length > 0 ? Math.min(...periodLows) : currentPrice,
    deltaPercent: calcDeltaPercent(currentPrice, previousPrice),
    marketCount: markets.length,
    markets,
    updatedAt: doc.updatedAt,
  };
};

async function triggerMlRetrain(savedDocs = [], affectedPairs = []) {
  const baseUrl = String(process.env.ML_SERVICE_URL || '').trim().replace(/\/+$/, '');
  if (!baseUrl || savedDocs.length === 0 || affectedPairs.length === 0) {
    return null;
  }

  const trainingRecords = [];
  for (const doc of savedDocs) {
    for (const h of doc.history || []) {
      const price = Number(h.modalPrice);
      if (!h.date || !h.marketName || !Number.isFinite(price) || price <= 0) continue;
      trainingRecords.push({
        date: toDayKey(h.date),
        commodity: doc.name,
        market: h.marketName,
        modal_price: price,
        min_price:
          Number.isFinite(Number(h.minPrice)) && Number(h.minPrice) > 0
            ? Number(h.minPrice)
            : price,
        max_price:
          Number.isFinite(Number(h.maxPrice)) && Number(h.maxPrice) > 0
            ? Number(h.maxPrice)
            : price,
      });
    }
  }

  if (trainingRecords.length === 0) {
    return null;
  }

  // Wake Render free-tier ML service before sending retrain payload
  try {
    await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(45000) });
  } catch {
    // Proceed to /retrain attempt even if wake ping timed out
  }

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const res = await fetch(`${baseUrl}/retrain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pairs: affectedPairs,
          records: trainingRecords,
        }),
        signal: AbortSignal.timeout(60000),
      });

      if (res.ok) {
        const data = await res.json();
        console.log(`[ML Retrain] Updated ${data.retrainedCount ?? 0} models`);
        return data;
      }

      if (res.status === 502 || res.status === 503 || res.status === 504) {
        console.warn(`[ML Retrain] Attempt ${attempt} received HTTP ${res.status}, retrying in 5s...`);
        await new Promise((r) => setTimeout(r, 5000));
        continue;
      }

      const errText = await res.text().catch(() => '');
      console.error(`[ML Retrain] HTTP ${res.status}: ${errText.slice(0, 200)}`);
      return null;
    } catch (err) {
      if (attempt === 2) {
        console.error('[ML Retrain] Failed to trigger retrain:', err.message);
      } else {
        await new Promise((r) => setTimeout(r, 5000));
      }
    }
  }

  return null;
}

/**
 * records: Array<{
 *   date: Date | string,
 *   commodity: string,
 *   category?: string,
 *   unit?: string,
 *   market: string,
 *   modalPrice: number,
 *   minPrice?: number,
 *   maxPrice?: number
 * }>
 */
async function ingestPriceRecords(
  records = [],
  { io = null, retrain = true, allowDeleted = false } = {}
) {
  if (!Array.isArray(records) || records.length === 0) {
    return { updatedCommodities: [], triggeredNotifications: [], mlRetrain: null, skippedRows: 0 };
  }

  const deletedDocs = allowDeleted
    ? []
    : await DeletedCommodity.find({}, 'normalizedName').lean();
  const deletedSet = new Set(
    deletedDocs.map((d) => String(d.normalizedName || '').trim().toLowerCase()).filter(Boolean)
  );

  const beforeEvalTime = new Date();
  const byCommodity = new Map();
  let skippedRows = 0;

  for (const r of records) {
    const commodityName = String(r.commodity || '').trim();
    const marketName = String(r.market || '').trim();
    const districtName = String(r.district || '').trim();
    const date = new Date(r.date);
    const modalPrice = Number(r.modalPrice);

    if (!commodityName || !marketName || Number.isNaN(date.getTime()) || !Number.isFinite(modalPrice) || modalPrice <= 0) {
      skippedRows += 1;
      continue;
    }

    if (!resolveAllowedCity({ market: marketName, district: districtName })) {
      skippedRows += 1;
      continue;
    }

    const cKey = commodityName.toLowerCase();
    if (!allowDeleted && deletedSet.has(cKey)) {
      skippedRows += 1;
      continue;
    }

    const minPrice = Number.isFinite(Number(r.minPrice)) && Number(r.minPrice) > 0
      ? Number(r.minPrice)
      : modalPrice;
    const maxPrice = Number.isFinite(Number(r.maxPrice)) && Number(r.maxPrice) > 0
      ? Number(r.maxPrice)
      : modalPrice;

    if (!byCommodity.has(cKey)) {
      byCommodity.set(cKey, {
        name: commodityName,
        category: inferCategory(commodityName, r.category),
        unit: r.unit || 'Quintal',
        byMarket: new Map(),
      });
    }

    const cGroup = byCommodity.get(cKey);
    const mKey = marketName.toLowerCase();
    if (!cGroup.byMarket.has(mKey)) {
      cGroup.byMarket.set(mKey, { market: marketName, rows: [] });
    }

    cGroup.byMarket.get(mKey).rows.push({
      date,
      marketName,
      modalPrice,
      minPrice: Math.min(minPrice, maxPrice),
      maxPrice: Math.max(minPrice, maxPrice),
    });
  }

  const updatedCommodities = [];
  const savedDocs = [];
  const affectedPairs = [];

  for (const [, cGroup] of byCommodity.entries()) {
    let doc = await Commodity.findOne({
      name: new RegExp(`^${cGroup.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    });

    if (!doc) {
      const imageUrl = await resolveCommodityImage(cGroup.name);
      doc = new Commodity({
        name: cGroup.name,
        category: cGroup.category,
        unit: cGroup.unit,
        imageUrl,
        markets: [],
        history: [],
      });
    } else {
      if (cGroup.category && !doc.category) {
        doc.category = cGroup.category;
      }
      if (!doc.imageUrl) {
        doc.imageUrl = await resolveCommodityImage(doc.name);
      }
    }

    const historyMap = new Map();
    for (const h of doc.history || []) {
      const key = `${String(h.marketName || '').toLowerCase()}||${toDayKey(h.date)}`;
      historyMap.set(key, {
        date: new Date(h.date),
        marketName: h.marketName,
        modalPrice: Number(h.modalPrice),
        minPrice: Number(h.minPrice ?? h.modalPrice),
        maxPrice: Number(h.maxPrice ?? h.modalPrice),
      });
    }

    for (const [, mGroup] of cGroup.byMarket.entries()) {
      affectedPairs.push([doc.name, mGroup.market]);

      const sortedRows = [...mGroup.rows].sort((a, b) => a.date - b.date);
      const latestRow = sortedRows[sortedRows.length - 1];
      const priorRow = sortedRows.length > 1 ? sortedRows[sortedRows.length - 2] : null;

      for (const row of sortedRows) {
        const hKey = `${mGroup.market.toLowerCase()}||${toDayKey(row.date)}`;
        historyMap.set(hKey, row);
      }

      const batchMin = Math.min(...sortedRows.map((x) => x.minPrice));
      const batchMax = Math.max(...sortedRows.map((x) => x.maxPrice));
      const existingIdx = (doc.markets || []).findIndex(
        (m) => String(m.marketName || '').toLowerCase() === mGroup.market.toLowerCase()
      );

      if (existingIdx >= 0) {
        const prevMarket = doc.markets[existingIdx];
        const prevPrice =
          priorRow && priorRow.modalPrice > 0
            ? priorRow.modalPrice
            : Number(prevMarket.currentPrice || latestRow.modalPrice);

        doc.markets[existingIdx] = {
          marketName: mGroup.market,
          currentPrice: latestRow.modalPrice,
          previousPrice: prevPrice,
          minPrice: Math.min(Number(prevMarket.minPrice || batchMin), batchMin),
          maxPrice: Math.max(Number(prevMarket.maxPrice || batchMax), batchMax),
          updatedAt: latestRow.date,
        };
      } else {
        doc.markets.push({
          marketName: mGroup.market,
          currentPrice: latestRow.modalPrice,
          previousPrice: priorRow ? priorRow.modalPrice : latestRow.modalPrice,
          minPrice: batchMin,
          maxPrice: batchMax,
          updatedAt: latestRow.date,
        });
      }
    }

    doc.history = [...historyMap.values()].sort((a, b) => a.date - b.date);
    doc.markModified('markets');
    doc.markModified('history');
    await doc.save();

    savedDocs.push(doc);
    updatedCommodities.push(summarizeCommodity(doc));
  }

  // Retrain affected (commodity, market) models on fresh mandi history
  const mlRetrain = retrain ? await triggerMlRetrain(savedDocs, affectedPairs) : null;

  // Evaluate active price alerts against newly saved Commodity prices
  await evaluateAllActiveAlerts();

  const triggeredNotifications = await Notification.find({
    createdAt: { $gte: new Date(beforeEvalTime.getTime() - 1000) },
  })
    .sort({ createdAt: -1 })
    .lean();

  if (io) {
    if (updatedCommodities.length > 0) {
      io.to('prices').emit('prices:updated', {
        commodities: updatedCommodities,
        timestamp: new Date().toISOString(),
      });
    }
    for (const notif of triggeredNotifications) {
      io.to(`user:${String(notif.user)}`).emit('notification:new', {
        notification: notif,
      });
    }
  }

  return { updatedCommodities, triggeredNotifications, mlRetrain, skippedRows };
}

module.exports = { ingestPriceRecords, summarizeCommodity };
