const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
      index: true,
    },
    commodity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Commodity',
      required: [true, 'Commodity is required'],
    },
    commodityName: {
      type: String,
      trim: true,
    },
    marketName: {
      type: String,
      required: [true, 'Market name is required'],
      trim: true,
    },
    condition: {
      type: String,
      enum: {
        values: ['above', 'below'],
        message: 'Condition must be either "above" or "below"',
      },
      required: [true, 'Condition is required'],
    },
    targetPrice: {
      type: Number,
      required: [true, 'Target price is required'],
      min: [0, 'Target price cannot be negative'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    triggeredAt: {
      type: Date,
      default: null,
    },
    lastCheckedPrice: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Alert', alertSchema);