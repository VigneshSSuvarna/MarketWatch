const express = require('express');
const rateLimit = require('express-rate-limit');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const { ingestPriceRecords } = require('../services/priceIngestionService');
const { runLiveFeedSync } = require('../services/liveFeedService');

const router = express.Router();

const feedLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many feed requests. Please try again in 15 minutes.' },
});

// POST /api/feeds/push  -> push array of price records
router.post('/push', authMiddleware, adminMiddleware, feedLimiter, async (req, res) => {
  try {
    const records = Array.isArray(req.body?.records) ? req.body.records : [];
    if (!records.length) {
      return res.status(400).json({ message: 'records array is required' });
    }
    const io = req.app.get('io');
    const result = await ingestPriceRecords(records, { io });
    return res.json({
      message: 'Real-time records ingested',
      skippedRows: result.skippedRows || 0,
      ...result,
    });
  } catch (err) {
    console.error('Feed push error:', err);
    return res.status(500).json({ message: 'Failed to ingest feed records' });
  }
});

// POST /api/feeds/sync  -> run a feed sync immediately
router.post('/sync', authMiddleware, adminMiddleware, feedLimiter, async (req, res) => {
  try {
    const io = req.app.get('io');
    const result = await runLiveFeedSync(io);
    return res.json({ message: 'Feed sync completed', ...(result || {}) });
  } catch (err) {
    console.error('Feed sync error:', err);
    return res.status(500).json({ message: 'Feed sync failed' });
  }
});

module.exports = router;
