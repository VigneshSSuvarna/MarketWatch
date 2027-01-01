const axios = require('axios');
const cron = require('node-cron');
const Commodity = require('../models/Commodity');
const { ingestPriceRecords } = require('./priceIngestionService');
const { resolveAllowedCity, isAllowedMarket } = require('../config/cities');

let isSyncing = false;
let cronTask = null;

const MARKET_ALIASES = {
  bangalore: 'Bengaluru',
  mysore: 'Mysuru',
};

const TRANSIENT_NET_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENETUNREACH',
  'EHOSTUNREACH',
  'EAI_AGAIN',
]);

function normalizeMarket(raw) {
  const clean = String(raw || '').trim();
  return MARKET_ALIASES[clean.toLowerCase()] || clean;
}

function parseGovDate(rawDate) {
  if (!rawDate) return new Date();
  const parts = String(rawDate).trim().split(/[/-]/);
  if (parts.length === 3) {
    const [d, m, y] = parts.map(Number);
    if (d && m && y) return new Date(Date.UTC(y, m - 1, d));
  }
  const parsed = new Date(rawDate);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

async function fetchExternalFeedRecords() {
  const mapped = [];
  const feedUrl = (process.env.MARKET_FEED_URL || '').trim();

  if (feedUrl && /^https?:\/\//i.test(feedUrl)) {
    try {
      const headers = {};
      if (process.env.MARKET_FEED_API_KEY) {
        headers.Authorization = `Bearer ${process.env.MARKET_FEED_API_KEY}`;
      }
      const res = await axios.get(feedUrl, { headers, timeout: 10000 });
      const rawRecords = Array.isArray(res.data?.records) ? res.data.records : [];

      for (const r of rawRecords) {
        const modalPrice = Number(r.modal_price ?? r.modalPrice);
        const market = normalizeMarket(r.market);
        const district = String(r.district ?? r.district_name ?? '').trim();
        const commodity = String(r.commodity || '').trim();
        if (!commodity || !market || !Number.isFinite(modalPrice) || modalPrice <= 0) continue;
        if (!resolveAllowedCity({ market, district })) continue;

        mapped.push({
          date: parseGovDate(r.arrival_date || r.date),
          commodity,
          market,
          district,
          unit: r.unit || 'Quintal',
          modalPrice,
          minPrice: Number(r.min_price ?? r.minPrice) || modalPrice,
          maxPrice: Number(r.max_price ?? r.maxPrice) || modalPrice,
        });
      }
    } catch (feedErr) {
      const code = feedErr?.code || feedErr?.cause?.code || '';
      if (TRANSIENT_NET_CODES.has(code)) {
        console.warn(
          `[liveFeedService] External feed unreachable (${code}) at ${feedUrl}; using live market fallback`
        );
      } else {
        console.error(
          '[liveFeedService] External fetch error, using live market fallback:',
          feedErr.message
        );
      }
    }
  }

  // Simulated price ticks run ONLY when explicitly opted in via ENABLE_SIMULATED_PRICES=true
  if (process.env.ENABLE_SIMULATED_PRICES === 'true') {
    const todayKey = new Date().toISOString().slice(0, 10);
    const coveredToday = new Set(
      mapped
        .filter((r) => new Date(r.date).toISOString().slice(0, 10) === todayKey)
        .map((r) => `${r.commodity.toLowerCase()}||${r.market.toLowerCase()}`)
    );

    const commodities = await Commodity.find({}).lean();
    const now = new Date();

    for (const doc of commodities) {
      for (const m of doc.markets || []) {
        if (!isAllowedMarket(m.marketName)) continue;
        const pairKey = `${String(doc.name).toLowerCase()}||${String(m.marketName).toLowerCase()}`;
        if (coveredToday.has(pairKey)) continue;

        const base = Number(m.currentPrice);
        if (!Number.isFinite(base) || base <= 0) continue;
        const pctJitter = (Math.random() - 0.48) * 0.015;
        const nextPrice = Math.max(1, Number((base * (1 + pctJitter)).toFixed(2)));

        mapped.push({
          date: now,
          commodity: doc.name,
          category: doc.category,
          unit: doc.unit,
          market: m.marketName,
          modalPrice: nextPrice,
          minPrice: Math.min(Number(m.minPrice || nextPrice), nextPrice),
          maxPrice: Math.max(Number(m.maxPrice || nextPrice), nextPrice),
        });
      }
    }
  }

  return mapped;
}

async function runLiveFeedSync(io) {
  if (isSyncing) return null;
  isSyncing = true;
  try {
    const records = await fetchExternalFeedRecords();
    if (!records.length) return { updatedCommodities: [], triggeredNotifications: [] };
    return await ingestPriceRecords(records, { io });
  } catch (err) {
    console.error('[liveFeedService] Sync failed:', err.message);
    return null;
  } finally {
    isSyncing = false;
  }
}

function startLiveFeedScheduler(io) {
  if (process.env.ENABLE_LIVE_FEED !== 'true') {
    console.log('[liveFeedService] Scheduler disabled (set ENABLE_LIVE_FEED=true to enable)');
    return;
  }

  const schedule = process.env.LIVE_FEED_CRON || '0 */6 * * *';
  if (cronTask) cronTask.stop();

  cronTask = cron.schedule(schedule, () => {
    runLiveFeedSync(io);
  });

  setTimeout(() => runLiveFeedSync(io), 5000);

  console.log(`[liveFeedService] Scheduled with cron "${schedule}"`);
}

module.exports = { runLiveFeedSync, startLiveFeedScheduler };