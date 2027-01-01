const mongoose = require('mongoose');
const Alert = require('../models/Alert');
const Commodity = require('../models/Commodity');
const { evaluateAlertsList, findMarketPrice } = require('../services/alertEvaluator');
const { createAlertSchema, updateAlertSchema, validateBody } = require('../utils/validation');
const { isAllowedMarket } = require('../config/cities');

// GET /api/alerts
const getAlerts = async (req, res) => {
  try {
    const alerts = await Alert.find({ user: req.user._id }).sort({ createdAt: -1 });
    const allowedAlerts = alerts.filter((a) => isAllowedMarket(a.marketName));
    const enriched = await evaluateAlertsList(allowedAlerts);
    return res.json({ alerts: enriched });
  } catch (err) {
    console.error('Get alerts error:', err);
    return res.status(500).json({ message: 'Failed to fetch alerts' });
  }
};

// POST /api/alerts
const createAlert = async (req, res) => {
  try {
    const check = validateBody(createAlertSchema, req.body);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }
    const { commodityId, marketName: cleanMarket, condition, targetPrice: numericTarget } = check.data;

    if (!mongoose.isValidObjectId(commodityId)) {
      return res.status(400).json({ message: 'Valid commodityId is required' });
    }
    if (!isAllowedMarket(cleanMarket)) {
      return res.status(400).json({
        message: 'Market must be in Bengaluru, Mysuru, Hyderabad, or Chennai',
      });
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

    const check = validateBody(updateAlertSchema, req.body);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }
    const { condition, targetPrice, isActive } = check.data;

    if (condition !== undefined) {
      alert.condition = condition;
    }

    if (targetPrice !== undefined) {
      alert.targetPrice = targetPrice;
    }

    if (isActive !== undefined) {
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
