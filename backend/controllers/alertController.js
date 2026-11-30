const mongoose = require('mongoose');
const Alert = require('../models/Alert');
const Commodity = require('../models/Commodity');
const { evaluateAlertsList, findMarketPrice } = require('../services/alertEvaluator');

// GET /api/alerts
const getAlerts = async (req, res) => {
  try {
    const alerts = await Alert.find({ user: req.user._id }).sort({ createdAt: -1 });
    const enriched = await evaluateAlertsList(alerts);
    return res.json({ alerts: enriched });
  } catch (err) {
    console.error('Get alerts error:', err);
    return res.status(500).json({ message: 'Failed to fetch alerts' });
  }
};

// POST /api/alerts
const createAlert = async (req, res) => {
  try {
    const { commodityId, marketName, condition, targetPrice } = req.body || {};

    if (!commodityId || !mongoose.isValidObjectId(commodityId)) {
      return res.status(400).json({ message: 'Valid commodityId is required' });
    }

    const cleanMarket = String(marketName || '').trim();
    if (!cleanMarket) {
      return res.status(400).json({ message: 'marketName is required' });
    }

    if (condition !== 'above' && condition !== 'below') {
      return res.status(400).json({ message: 'condition must be "above" or "below"' });
    }

    const numericTarget = Number(targetPrice);
    if (!Number.isFinite(numericTarget) || numericTarget < 0) {
      return res.status(400).json({ message: 'targetPrice must be a non-negative number' });
    }

    const commodity = await Commodity.findById(commodityId);
    if (!commodity) {
      return res.status(404).json({ message: 'Commodity not found' });
    }

    const alert = await Alert.create({
      user: req.user._id,
      commodity: commodity._id,
      commodityName: commodity.name,
      marketName: cleanMarket,
      condition,
      targetPrice: numericTarget,
    });

    const currentPrice = findMarketPrice(commodity, cleanMarket);

    return res.status(201).json({
      alert: {
        ...alert.toObject(),
        currentPrice,
      },
    });
  } catch (err) {
    console.error('Create alert error:', err);
    return res.status(500).json({ message: 'Failed to create alert' });
  }
};

// PATCH /api/alerts/:id
const updateAlert = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid alert ID' });
    }

    const alert = await Alert.findOne({ _id: id, user: req.user._id });
    if (!alert) {
      return res.status(404).json({ message: 'Alert not found' });
    }

    const { condition, targetPrice, isActive } = req.body || {};

    if (condition !== undefined) {
      if (condition !== 'above' && condition !== 'below') {
        return res.status(400).json({ message: 'condition must be "above" or "below"' });
      }
      alert.condition = condition;
    }

    if (targetPrice !== undefined) {
      const numericTarget = Number(targetPrice);
      if (!Number.isFinite(numericTarget) || numericTarget < 0) {
        return res.status(400).json({ message: 'targetPrice must be a non-negative number' });
      }
      alert.targetPrice = numericTarget;
    }

    if (isActive !== undefined) {
      if (typeof isActive !== 'boolean') {
        return res.status(400).json({ message: 'isActive must be a boolean' });
      }
      alert.isActive = isActive;
      if (isActive) {
        alert.triggeredAt = null;
      }
    }

    await alert.save();
    return res.json({ alert });
  } catch (err) {
    console.error('Update alert error:', err);
    return res.status(500).json({ message: 'Failed to update alert' });
  }
};

// DELETE /api/alerts/:id
const deleteAlert = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid alert ID' });
    }

    const deleted = await Alert.findOneAndDelete({ _id: id, user: req.user._id });
    if (!deleted) {
      return res.status(404).json({ message: 'Alert not found' });
    }

    return res.json({ message: 'Alert deleted', id: deleted._id });
  } catch (err) {
    console.error('Delete alert error:', err);
    return res.status(500).json({ message: 'Failed to delete alert' });
  }
};

module.exports = { getAlerts, createAlert, updateAlert, deleteAlert };
