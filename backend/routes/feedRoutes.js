const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const { ingestPriceRecords } = require('../services/priceIngestionService');
const { runLiveFeedSync } = require('../services/liveFeedService');

const router = express.Router();

// POST /api/feeds/push  -> push array of price records
router.post('/push', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const records = Array.isArray(req.body?.records) ? req.body.records : [];
    if (!records.length) {
      return res.status(400).json({ message: 'records array is required' });
    }
    const io = req.app.get('io');
    const result = await ingestPriceRecords(records, { io });
    return res.json({ message: 'Real-time records ingested', ...result });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to ingest feed records', error: err.message });
  }
});

// POST /api/feeds/sync  -> run a feed sync immediately
router.post('/sync', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const io = req.app.get('io');
    const result = await runLiveFeedSync(io);
    return res.json({ message: 'Feed sync completed', ...(result || {}) });
  } catch (err) {
    return res.status(500).json({ message: 'Feed sync failed', error: err.message });
  }
});

module.exports = router;