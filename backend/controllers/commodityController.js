const mongoose = require('mongoose');
const Commodity = require('../models/Commodity');
const Alert = require('../models/Alert');
const Notification = require('../models/Notification');
const User = require('../models/User');
const DeletedCommodity = require('../models/DeletedCommodity');
const {
  isAllowedMarket,
  filterAllowedMarkets,
  filterAllowedHistory,
} = require('../config/cities');

const calcDeltaPercent = (current, previous) => {
  if (!previous || Number(previous) === 0) return 0;
  return Number((((Number(current) - Number(previous)) / Number(previous)) * 100).toFixed(2));
};

const summarizeCommodity = (doc, selectedMarketFilter = '') => {
  const markets = filterAllowedMarkets(doc.markets);
  const history = filterAllowedHistory(doc.history);

  const normalizedMarket = String(selectedMarketFilter || '').trim().toLowerCase();
  const hasSpecificMarket = Boolean(normalizedMarket && normalizedMarket !== 'all');
  const activeMarket =
    (hasSpecificMarket &&
      markets.find((m) => String(m.marketName || '').toLowerCase() === normalizedMarket)) ||
    markets[0] ||
    null;

  const relevantMarkets = hasSpecificMarket && activeMarket ? [activeMarket] : markets;
  const relevantHistory =
    hasSpecificMarket && activeMarket
      ? history.filter(
          (h) =>
            String(h.marketName || '').toLowerCase() ===
            String(activeMarket.marketName || '').toLowerCase()
        )
      : history;

  const sortedHistory = [...relevantHistory].sort((a, b) => new Date(a.date) - new Date(b.date));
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
    ...relevantMarkets.map((m) => Number(m.maxPrice || m.currentPrice || 0)),
    ...relevantHistory.map((h) => Number(h.maxPrice || h.modalPrice || 0)),
  ].filter((v) => v > 0);

  const periodLows = [
    ...relevantMarkets.map((m) => Number(m.minPrice || m.currentPrice || 0)),
    ...relevantHistory.map((h) => Number(h.minPrice || h.modalPrice || 0)),
  ].filter((v) => v > 0);

  const periodHigh = periodHighs.length > 0 ? Math.max(...periodHighs) : currentPrice;
  const periodLow = periodLows.length > 0 ? Math.min(...periodLows) : currentPrice;
  const deltaPercent = calcDeltaPercent(currentPrice, previousPrice);

  return {
    _id: doc._id,
    name: doc.name,
    category: doc.category,
    unit: doc.unit,
    imageUrl: doc.imageUrl || '',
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
    const trimmedSearch = String(search || '').trim().toLowerCase();
    const trimmedCategory = String(category || '').trim().toLowerCase();
    const trimmedMarket = String(market || '').trim().toLowerCase();

    const [allDocs, deletedDocs] = await Promise.all([
      Commodity.find({}, 'name category unit imageUrl markets updatedAt')
        .sort({ name: 1 })
        .lean(),
      DeletedCommodity.find({}, 'normalizedName').lean(),
    ]);

    const deletedSet = new Set(
      deletedDocs.map((d) => String(d.normalizedName || '').trim().toLowerCase()).filter(Boolean)
    );

    const activeDocs = allDocs
      .filter((doc) => !deletedSet.has(String(doc.name || '').trim().toLowerCase()))
      .map((doc) => ({
        ...doc,
        markets: filterAllowedMarkets(doc.markets),
      }))
      .filter((doc) => doc.markets.length > 0);

    const categories = [...new Set(activeDocs.map((d) => d.category).filter(Boolean))].sort();
    const marketSet = new Set();
    activeDocs.forEach((d) =>
      (d.markets || []).forEach((m) => {
        if (m.marketName) marketSet.add(m.marketName);
      })
    );

    const filteredDocs = activeDocs.filter((doc) => {
      if (trimmedCategory && trimmedCategory !== 'all') {
        if (String(doc.category || '').toLowerCase() !== trimmedCategory) return false;
      }

      if (trimmedMarket && trimmedMarket !== 'all') {
        const hasMarket = (doc.markets || []).some(
          (m) => String(m.marketName || '').toLowerCase() === trimmedMarket
        );
        if (!hasMarket) return false;
      }

      if (trimmedSearch) {
        const nameMatch = String(doc.name || '').toLowerCase().includes(trimmedSearch);
        const catMatch = String(doc.category || '').toLowerCase().includes(trimmedSearch);
        const mktMatch = (doc.markets || []).some((m) =>
          String(m.marketName || '').toLowerCase().includes(trimmedSearch)
        );
        if (!nameMatch && !catMatch && !mktMatch) return false;
      }

      return true;
    });

    const items = filteredDocs.map((doc) => summarizeCommodity(doc, market));

    return res.json({
      count: items.length,
      commodities: items,
      filters: {
        categories,
        markets: [...marketSet].sort(),
      },
    });
  } catch (err) {
    console.error('Get commodities error:', err);
    return res.status(500).json({ message: 'Failed to fetch commodities' });
  }
};

// GET /api/commodities/:id
const getCommodityById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid commodity ID' });
    }

    const doc = await Commodity.findById(id).lean();
    if (!doc) {
      return res.status(404).json({ message: 'Commodity not found' });
    }

    const isDeleted = await DeletedCommodity.exists({
      normalizedName: String(doc.name || '').trim().toLowerCase(),
    });
    if (isDeleted) {
      return res.status(404).json({ message: 'Commodity not found' });
    }

    const allowedMarkets = filterAllowedMarkets(doc.markets);
    if (allowedMarkets.length === 0) {
      return res.status(404).json({ message: 'Commodity not found' });
    }

    const filteredDoc = {
      ...doc,
      markets: allowedMarkets,
      history: filterAllowedHistory(doc.history),
    };

    const summary = summarizeCommodity(filteredDoc, req.query.market || '');
    const sortedHistory = [...filteredDoc.history].sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );

    return res.json({
      commodity: {
        ...summary,
        imageUrl: doc.imageUrl || '',
        history: sortedHistory,
      },
    });
  } catch (err) {
    console.error('Get commodity details error:', err);
    return res.status(500).json({ message: 'Failed to fetch commodity details' });
  }
};

// DELETE /api/commodities/:id
const deleteCommodity = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid commodity ID' });
    }

    const deleted = await Commodity.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Commodity not found' });
    }

    const normalizedName = String(deleted.name || '').trim().toLowerCase();

    await Promise.all([
      normalizedName
        ? DeletedCommodity.updateOne(
            { normalizedName },
            { $set: { deletedAt: new Date() } },
            { upsert: true }
          )
        : Promise.resolve(),
      Alert.deleteMany({ commodity: deleted._id }),
      Notification.deleteMany({ commodity: deleted._id }),
      User.updateMany(
        {},
        { $pull: { watchlist: { commodity: deleted._id }, hiddenCommodities: deleted._id } }
      ),
    ]);

    const io = req.app.get('io');
    if (io) {
      io.emit('commodity:deleted', {
        id: String(deleted._id),
        name: deleted.name,
      });
    }

    return res.json({
      message: 'Commodity deleted permanently',
      id: String(deleted._id),
    });
  } catch (err) {
    console.error('Delete commodity error:', err);
    return res.status(500).json({ message: 'Failed to delete commodity' });
  }
};

module.exports = { getCommodities, getCommodityById, deleteCommodity };
