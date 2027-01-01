const mongoose = require('mongoose');

const deletedCommoditySchema = new mongoose.Schema(
  {
    normalizedName: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('DeletedCommodity', deletedCommoditySchema);
