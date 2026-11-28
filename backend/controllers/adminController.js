const axios = require('axios');
const Commodity = require('../models/Commodity');
const { parsePriceCsv } = require('../utils/parsePriceCsv');

const ML_BASE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

const toDayKey = (dateVal) => new Date(dateVal).toISOString().slice(0, 10);

// POST /api/admin/import-csv
const importPriceCsv = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ message: 'Please upload a .csv file under field name "file"' });
    }

    const parsed = parsePriceCsv(req.file.buffer);
    if (parsed.totalRows === 0) {
      return res.status(400).json({
        message: 'CSV file is empty or has no data rows',
        summary: {
          totalRows: 0,
          importedRows: 0,
          skippedRows: 0,
          commoditiesUpdated: 0,
          affectedCommodities: [],
          affectedMarkets: [],
          errors: [],
        },
      });
    }

    if (parsed.groups.length === 0) {
      return res.status(400).json({
        message: 'No valid rows found in CSV',
        summary: {
          totalRows: parsed.totalRows,
          importedRows: 0,
          skippedRows: parsed.skippedRows,
          commoditiesUpdated: 0,
          affectedCommodities: [],
          affectedMarkets: [],
          errors: parsed.errors,
        },
      });
    }

    // Group parsed (commodity, market) batches by commodity name (case-insensitive)
    const byCommodity = new Map();
    for (const grp of parsed.groups) {
      const cKey = grp.commodity.toLowerCase();
      if (!byCommodity.has(cKey)) {
        byCommodity.set(cKey, {
          name: grp.commodity,
          category: grp.category,
          unit: grp.unit,
          marketBatches: [],
        });
      }
      byCommodity.get(cKey).marketBatches.push(grp);
    }

    const affectedCommodities = new Set();
    const affectedMarkets = new Set();
    let commoditiesUpdated = 0;

    for (const [, batch] of byCommodity.entries()) {
      let doc = await Commodity.findOne({
        name: new RegExp(`^${batch.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      });

      if (!doc) {
        doc = new Commodity({
          name: batch.name,
          category: batch.category,
          unit: batch.unit,
          markets: [],
          history: [],
        });
      } else if (batch.category && !doc.category) {
        doc.category = batch.category;
      }

      // Index existing history by marketName + YYYY-MM-DD
      const historyMap = new Map();
      for (const h of doc.history || []) {
        const key = `${String(h.marketName || '').toLowerCase()}||${toDayKey(h.date)}`;
        historyMap.set(key, {
          date: new Date(h.date),
          marketName: h.marketName,
          modalPrice: Number(h.modalPrice),
          minPrice: Number(h.minPrice ?? h.modalPrice),
          maxPrice: Number(h.maxPrice ?? h.modalPrice),
        });
      }

      for (const mBatch of batch.marketBatches) {
        const sortedRecs = [...mBatch.records].sort((a, b) => a.date - b.date);
        const latestRec = sortedRecs[sortedRecs.length - 1];
        const priorRec = sortedRecs.length > 1 ? sortedRecs[sortedRecs.length - 2] : null;

        for (const rec of sortedRecs) {
          const hKey = `${mBatch.market.toLowerCase()}||${toDayKey(rec.date)}`;
          historyMap.set(hKey, {
            date: rec.date,
            marketName: mBatch.market,
            modalPrice: rec.modalPrice,
            minPrice: rec.minPrice,
            maxPrice: rec.maxPrice,
          });
        }

        const existingMarketIdx = (doc.markets || []).findIndex(
          (m) => String(m.marketName || '').toLowerCase() === mBatch.market.toLowerCase()
        );

        const batchMin = Math.min(...sortedRecs.map((r) => r.minPrice));
        const batchMax = Math.max(...sortedRecs.map((r) => r.maxPrice));

        if (existingMarketIdx >= 0) {
          const prevMarket = doc.markets[existingMarketIdx];
          const prevPrice =
            priorRec && priorRec.modalPrice > 0
              ? priorRec.modalPrice
              : Number(prevMarket.currentPrice || latestRec.modalPrice);

          doc.markets[existingMarketIdx] = {
            marketName: mBatch.market,
            currentPrice: latestRec.modalPrice,
            previousPrice: prevPrice,
            minPrice: Math.min(Number(prevMarket.minPrice || batchMin), batchMin),
            maxPrice: Math.max(Number(prevMarket.maxPrice || batchMax), batchMax),
            updatedAt: latestRec.date,
          };
        } else {
          doc.markets.push({
            marketName: mBatch.market,
            currentPrice: latestRec.modalPrice,
            previousPrice: priorRec ? priorRec.modalPrice : latestRec.modalPrice,
            minPrice: batchMin,
            maxPrice: batchMax,
            updatedAt: latestRec.date,
          });
        }

        affectedMarkets.add(mBatch.market);
      }

      doc.history = [...historyMap.values()].sort((a, b) => a.date - b.date);
      doc.markModified('markets');
      doc.markModified('history');
      await doc.save();

      commoditiesUpdated += 1;
      affectedCommodities.add(doc.name);
    }

    let retrainStatus = null;
    if (String(req.query.retrain || '').toLowerCase() === 'true') {
      try {
        const mlRes = await axios.post(`${ML_BASE_URL}/train`, {}, { timeout: 30000 });
        retrainStatus = mlRes.data;
      } catch (mlErr) {
        retrainStatus = { error: mlErr.message };
      }
    }

    return res.status(200).json({
      message: 'CSV import completed',
      summary: {
        totalRows: parsed.totalRows,
        importedRows: parsed.validRows,
        skippedRows: parsed.skippedRows,
        commoditiesUpdated,
        affectedCommodities: [...affectedCommodities].sort(),
        affectedMarkets: [...affectedMarkets].sort(),
        errors: parsed.errors,
        retrain: retrainStatus,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to import CSV', error: err.message });
  }
};

module.exports = { importPriceCsv };