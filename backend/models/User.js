const mongoose = require('mongoose');

const watchlistItemSchema = new mongoose.Schema(
  {
    commodity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Commodity',
      required: true,
    },
    market: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

const preferencesSchema = new mongoose.Schema(
  {
    defaultMarket: { type: String, trim: true, default: '' },
    defaultHorizon: { type: Number, enum: [7, 14], default: 7 },
    unitPreference: { type: String, enum: ['kg', 'quintal'], default: 'kg' },
    compactTables: { type: Boolean, default: false },
    notifications: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
      priceAlerts: { type: Boolean, default: true },
      weeklyDigest: { type: Boolean, default: false },
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    phone: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    district: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, maxlength: 160, default: '' },
    userType: {
      type: String,
      enum: ['farmer', 'trader', 'household', 'other'],
      default: 'farmer',
    },
    avatarColor: { type: String, trim: true, default: '#14b8a6' },
    avatar: { type: String, default: '' },
    preferences: {
      type: preferencesSchema,
      default: () => ({}),
    },
    watchlist: [watchlistItemSchema],
    hiddenCommodities: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Commodity',
      },
    ],
    tokenVersion: { type: Number, default: 0 },
    passwordResetToken: { type: String, default: null },
    passwordResetExpires: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
