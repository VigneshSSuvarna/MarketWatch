const mongoose = require('mongoose');
const Commodity = require('../models/Commodity');
const { fetchPrediction } = require('../services/mlServiceClient');
const {
  isAllowedMarket,
  filterAllowedMarkets,
  filterAllowedHistory,
} = require('../config/cities');

const buildFallbackForecast = (commodityName, market, horizon, history) => {
  const prices = history.map((h) => Number(h.modal_price)).filter(Number.isFinite);
  const currentPrice = prices.length ? prices[prices.length - 1] : 0;
  const recent = prices.slice(-7);
  const avg = recent.length
    ? recent.reduce((sum, p) => sum + p, 0) / recent.length
    : currentPrice;

  const variance =
    recent.length > 1
      ? recent.reduce((sum, p) => sum + Math.pow(p - avg, 2), 0) / recent.length
      : Math.pow(currentPrice * 0.03, 2);
  const std = Math.sqrt(variance) || currentPrice * 0.03;

  const lastDate = history.length
    ? new Date(history[history.length - 1].date)
    : new Date();

  const forecast = Array.from({ length: horizon }, (_, idx) => {
    const step = idx + 1;
    const d = new Date(lastDate);
    d.setDate(d.getDate() + step);
    const band = 1.645 * std * Math.sqrt(1 + idx * 0.12);
    return {
      date: d.toISOString().slice(0, 10),
      predictedPrice: Number(avg.toFixed(2)),
      baselinePrice: Number(avg.toFixed(2)),
      lowerBound: Number(Math.max(0, avg - band).toFixed(2)),
      upperBound: Number((avg + band).toFixed(2)),
    };
  });

  const endPrice = forecast[forecast.length - 1]?.predictedPrice ?? currentPrice;
  const projectedDeltaPercent =
    currentPrice > 0
      ? Number((((endPrice - currentPrice) / currentPrice) * 100).toFixed(2))
      : 0;

  return {
    commodity: commodityName,
    market: market || 'Default',
    horizon,
    currentPrice: Number(currentPrice.toFixed(2)),
    projectedEndPrice: Number(endPrice.toFixed(2)),
    projectedDeltaPercent,
    forecast,
    keyDrivers: [
      { feature: 'roll_mean_7', label: '7-day moving average baseline', importance: 60.0 },
      { feature: 'lag_1', label: "Yesterday's modal price momentum", importance: 40.0 },
    ],
    anomaly: {
      is_anomaly: false,
      z_score: 0,
      reason: 'Fallback moving-average mode (ML service offline)',
    },
    metrics: { rf_mae: null, rf_rmse: null, baseline_mae: null },
    generatedAt: new Date().toISOString(),
  };
};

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

    const allowedMarkets = filterAllowedMarkets(commodity.markets);
    if (allowedMarkets.length === 0) {
      return res.status(404).json({ message: 'No allowed mandi data for this commodity' });
    }

    const requestedMarket = String(market || '').trim();
    if (requestedMarket && !isAllowedMarket(requestedMarket)) {
      return res.status(400).json({
        message: 'Market must be in Bengaluru, Mysuru, Hyderabad, or Chennai',
      });
    }

    const resolvedMarket = requestedMarket || allowedMarkets[0].marketName;

    const marketHistory = filterAllowedHistory(commodity.history)
      .filter(
        (h) =>
          !resolvedMarket ||
          String(h.marketName || '').toLowerCase() === resolvedMarket.toLowerCase()
      )
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .map((h) => ({
        date: new Date(h.date).toISOString().slice(0, 10),
        modal_price: Number(h.modalPrice),
      }));

    const parsedHorizon = Number(horizon) === 14 ? 14 : 7;

    try {
      const prediction = await fetchPrediction({
        commodity: commodity.name,
        market: resolvedMarket,
        horizon: parsedHorizon,
        history: marketHistory,
      });

      return res.json({
        commodityId: commodity._id,
        ...prediction,
      });
    } catch (mlErr) {
      const status = mlErr.response?.status;
      const detail = mlErr.response?.data?.detail;
      console.warn(
        `[forecast] Falling back for ${commodity.name} (${resolvedMarket}) [status=${status || mlErr.code || 'err'}]:`,
        detail || mlErr.message
      );
      const fallback = buildFallbackForecast(
        commodity.name,
        resolvedMarket,
        parsedHorizon,
        marketHistory.slice(-30)
      );
      return res.json({
        commodityId: commodity._id,
        fallbackReason: 'ML service unavailable',
        ...fallback,
      });
    }
  } catch (err) {
    console.error('Forecast generation error:', err);
    return res.status(500).json({
      message: 'Failed to generate forecast',
    });
  }
};

module.exports = { getCommodityForecast };