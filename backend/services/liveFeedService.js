const axios = require('axios');
const cron = require('node-cron');
const Commodity = require('../models/Commodity');
const { ingestPriceRecords } = require('./priceIngestionService');

let isSyncing = false;
let cronTask = null;

async function fetchExternalFeedRecords() {
  const feedUrl = process.env.MARKET_FEED_URL;
  if (feedUrl) {
    const headers = {};
    if (process.env.MARKET_FEED_API_KEY) {
      headers.Authorization = `Bearer ${process.env.MARKET_FEED_API_KEY}`;
    }
    const res = await axios.get(feedUrl, { headers, timeout: 15000 });
    return Array.isArray(res.data?.records) ? res.data.records : [];
  }

  // Dev fallback: nudge existing mandi prices slightly so real-time updates & alerts can be tested end-to-end
  const commodities = await Commodity.find({}).limit(10).lean();
  const now = new Date();
  const simulated = [];

  for (const doc of commodities) {
    for (const m of doc.markets || []) {
      const base = Number(m.currentPrice);
      if (!Number.isFinite(base) || base <= 0) continue;
      const pctJitter = (Math.random() - 0.48) * 0.015; // ~ -0.7% to +0.8%
      const nextPrice = Math.max(1, Number((base * (1 + pctJitter)).toFixed(2)));
      simulated.push({
        date: now,
        commodity: doc.name,
        category: doc.category,
        unit: doc.unit,
        market: m.marketName,
        modalPrice: nextPrice,
        minPrice: Math.min(Number(m.minPrice || nextPrice), nextPrice),
        maxPrice: Math.max(Number(m.maxPrice || nextPrice), nextPrice),
      });
    }
  }

  return simulated;
}

async function runLiveFeedSync(io) {
  if (isSyncing) return null;
  isSyncing = true;
  try {
    const records = await fetchExternalFeedRecords();
    if (!records.length) return { updatedCommodities: [], triggeredNotifications: [] };
    return await ingestPriceRecords(records, { io });
  } catch (err) {
    console.error('[liveFeedService] Sync failed:', err.message);
    return null;
  } finally {
    isSyncing = false;
  }
}

function startLiveFeedScheduler(io) {
  if (process.env.ENABLE_LIVE_FEED !== 'true') {
    console.log('[liveFeedService] Scheduler disabled (set ENABLE_LIVE_FEED=true to enable)');
    return;
  }

  const schedule = process.env.LIVE_FEED_CRON || '*/5 * * * *';
  if (cronTask) cronTask.stop();

  cronTask = cron.schedule(schedule, () => {
    runLiveFeedSync(io);
  });

  console.log(`[liveFeedService] Scheduled with cron "${schedule}"`);
}

module.exports = { runLiveFeedSync, startLiveFeedScheduler };