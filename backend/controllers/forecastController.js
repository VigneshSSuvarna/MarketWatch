const mongoose = require('mongoose');
const Commodity = require('../models/Commodity');
const { fetchPrediction } = require('../services/mlServiceClient');

// GET /api/forecasts/:commodityId?market=...&horizon=7
const getCommodityForecast = async (req, res) => {
  try {
    const { commodityId } = req.params;
    const { market = '', horizon = '7' } = req.query;

    if (!mongoose.isValidObjectId(commodityId)) {
      return res.status(400).json({ message: 'Invalid commodity ID' });
    }

    const commodity = await Commodity.findById(commodityId);
    if (!commodity) {
      return res.status(404).json({ message: 'Commodity not found' });
    }

    const selectedMarket =
      market.trim() ||
      (commodity.markets && commodity.markets[0] ? commodity.markets[0].marketName : '');

    const filteredHistory = (commodity.history || [])
      .filter((h) => !selectedMarket || h.marketName.toLowerCase() === selectedMarket.toLowerCase())
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(-30)
      .map((h) => ({
        date: new Date(h.date).toISOString().slice(0, 10),
        modal_price: Number(h.modalPrice),
      }));

    const parsedHorizon = Number(horizon) === 14 ? 14 : 7;

    const forecastData = await fetchPrediction({
      commodity: commodity.name,
      market: selectedMarket,
      horizon: parsedHorizon,
      history: filteredHistory,
    });

    return res.json({
      commodityId: commodity._id,
      ...forecastData,
    });
  } catch (err) {
    const status = err.response?.status || 502;
    const detail = err.response?.data?.detail || err.message || 'ML service unavailable';
    return res.status(status).json({
      message: 'Failed to generate forecast',
      error: detail,
    });
  }
};

module.exports = { getCommodityForecast };