const mongoose = require('mongoose');
const Commodity = require('../models/Commodity');

const calcDeltaPercent = (current, previous) => {
  if (!previous || Number(previous) === 0) return 0;
  return Number((((Number(current) - Number(previous)) / Number(previous)) * 100).toFixed(2));
};

const summarizeCommodity = (doc, selectedMarketFilter = '') => {
  const markets = Array.isArray(doc.markets) ? doc.markets : [];
  const history = Array.isArray(doc.history) ? doc.history : [];

  const normalizedMarket = selectedMarketFilter.trim().toLowerCase();
  const activeMarket =
    (normalizedMarket &&
      markets.find((m) => (m.marketName || '').toLowerCase() === normalizedMarket)) ||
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
    activeMarket && activeMarket.previousPrice > 0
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

  const periodHigh = periodHighs.length > 0 ? Math.max(...periodHighs) : currentPrice;
  const periodLow = periodLows.length > 0 ? Math.min(...periodLows) : currentPrice;
  const deltaPercent = calcDeltaPercent(currentPrice, previousPrice);

  return {
    _id: doc._id,
    name: doc.name,
    category: doc.category,
    unit: doc.unit,
    activeMarket: activeMarket ? activeMarket.marketName : null,
    currentPrice,
    previousPrice,
    periodHigh,
    periodLow,
    deltaPercent,
    marketCount: markets.length,
    markets,
    updatedAt: doc.updatedAt,
  };
};

// GET /api/commodities?search=&category=&market=
const getCommodities = async (req, res) => {
  try {
    const { search = '', category = '', market = '' } = req.query;
    const query = {};

    if (search.trim()) {
      const safeRegex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: safeRegex }, { category: safeRegex }, { 'markets.marketName': safeRegex }];
    }

    if (category.trim() && category.trim().toLowerCase() !== 'all') {
      query.category = new RegExp(`^${category.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }

    if (market.trim() && market.trim().toLowerCase() !== 'all') {
      query['markets.marketName'] = new RegExp(
        `^${market.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
        'i'
      );
    }

    const docs = await Commodity.find(query).sort({ name: 1 });
    const items = docs.map((doc) => summarizeCommodity(doc, market));

    const allDocs = Object.keys(query).length > 0 ? await Commodity.find({}) : docs;
    const categories = [...new Set(allDocs.map((d) => d.category).filter(Boolean))].sort();
    const marketSet = new Set();
    allDocs.forEach((d) =>
      (d.markets || []).forEach((m) => {
        if (m.marketName) marketSet.add(m.marketName);
      })
    );

    return res.json({
      count: items.length,
      commodities: items,
      filters: {
        categories,
        markets: [...marketSet].sort(),
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch commodities', error: err.message });
  }
};

// GET /api/commodities/:id
const getCommodityById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid commodity ID' });
    }

    const doc = await Commodity.findById(id);
    if (!doc) {
      return res.status(404).json({ message: 'Commodity not found' });
    }

    const summary = summarizeCommodity(doc, req.query.market || '');
    const sortedHistory = [...(doc.history || [])].sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );

    return res.json({
      commodity: {
        ...summary,
        history: sortedHistory,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch commodity details', error: err.message });
  }
};

module.exports = { getCommodities, getCommodityById };
