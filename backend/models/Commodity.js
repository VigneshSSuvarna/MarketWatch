const mongoose = require('mongoose');

const marketEntrySchema = new mongoose.Schema(
  {
    marketName: {
      type: String,
      required: [true, 'Market name is required'],
      trim: true,
    },
    currentPrice: {
      type: Number,
      required: [true, 'Current price is required'],
      min: 0,
    },
    previousPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    minPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const historyEntrySchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'History date is required'],
    },
    marketName: {
      type: String,
      required: [true, 'Market name is required'],
      trim: true,
    },
    modalPrice: {
      type: Number,
      required: [true, 'Modal price is required'],
      min: 0,
    },
    minPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

// backend/models/Commodity.js
const commoditySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Commodity name is required'],
      trim: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      index: true,
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      trim: true,
      default: 'Quintal',
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    markets: {
      type: [marketEntrySchema],
      default: [],
    },
    history: {
      type: [historyEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

commoditySchema.index({ name: 1, category: 1 });

module.exports = mongoose.model('Commodity', commoditySchema);