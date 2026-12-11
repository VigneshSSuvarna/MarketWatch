const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Commodity = require('../models/Commodity');
const { ingestPriceRecords } = require('../services/priceIngestionService');

async function runLocalTest() {
  await connectDB();

  const testRecords = [
    {
      date: '2026-12-09',
      commodity: 'Tomato',
      category: 'Vegetables',
      unit: 'Quintal',
      market: 'Bengaluru',
      modalPrice: 2050,
      minPrice: 1850,
      maxPrice: 2250,
    },
    {
      date: '2026-12-09',
      commodity: 'Garlic',
      category: 'Vegetables',
      unit: 'Quintal',
      market: 'Bengaluru',
      modalPrice: 14200,
      minPrice: 12800,
      maxPrice: 15500,
    },
  ];

  try {
    console.log('\n--- Running ingestPriceRecords test ---');
    const result = await ingestPriceRecords(testRecords);

    console.log('Updated commodities count:', result.updatedCommodities.length);
    for (const item of result.updatedCommodities) {
      console.log({
        name: item.name,
        category: item.category,
        activeMarket: item.activeMarket,
        currentPrice: item.currentPrice,
        imageUrl: item.imageUrl || '(empty)',
      });
    }

    const garlicDoc = await Commodity.findOne({ name: /^garlic$/i }).lean();
    console.log('\nSaved Garlic doc in MongoDB:', {
      _id: garlicDoc?._id,
      name: garlicDoc?.name,
      imageUrl: garlicDoc?.imageUrl || '(empty)',
      markets: garlicDoc?.markets,
    });
  } finally {
    // Clean up synthetic test crop ("Garlic") so your DB stays tidy
    await Commodity.deleteOne({ name: /^garlic$/i });
    await mongoose.disconnect();
    console.log('\nCleaned up test crop and disconnected from MongoDB.');
  }
}

runLocalTest().catch((err) => {
  console.error('Local test failed:', err);
  process.exit(1);
});