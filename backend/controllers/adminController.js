const axios = require('axios');
const { parsePriceCsv } = require('../utils/parsePriceCsv');
const { ingestPriceRecords } = require('../services/priceIngestionService');

const ML_BASE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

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

    const flatRecords = [];
    const affectedMarkets = new Set();

    for (const grp of parsed.groups) {
      affectedMarkets.add(grp.market);
      for (const rec of grp.records) {
        flatRecords.push({
          date: rec.date,
          commodity: grp.commodity,
          category: grp.category,
          unit: grp.unit,
          market: grp.market,
          modalPrice: rec.modalPrice,
          minPrice: rec.minPrice,
          maxPrice: rec.maxPrice,
        });
      }
    }

    const io = req.app.get('io');
    const { updatedCommodities, skippedRows: ingestionSkipped = 0 } =
      await ingestPriceRecords(flatRecords, { io });

    let retrainStatus = null;
    if (String(req.query.retrain || '').toLowerCase() === 'true') {
      try {
        const mlRes = await axios.post(
          `${ML_BASE_URL}/train`,
          {},
          {
            timeout: 30000,
            headers: { 'X-ML-Admin-Key': process.env.ML_ADMIN_KEY || '' },
          }
        );
        retrainStatus = mlRes.data;
      } catch (mlErr) {
        console.error('ML retrain error:', mlErr.message);
        retrainStatus = { error: 'ML retrain failed' };
      }
    }

    const totalSkipped = parsed.skippedRows + ingestionSkipped;
    const importedRows = Math.max(0, parsed.validRows - ingestionSkipped);

    return res.status(200).json({
      message: 'CSV import completed',
      summary: {
        totalRows: parsed.totalRows,
        importedRows,
        skippedRows: totalSkipped,
        commoditiesUpdated: updatedCommodities.length,
        affectedCommodities: updatedCommodities.map((c) => c.name).sort(),
        affectedMarkets: [...affectedMarkets].sort(),
        errors: parsed.errors,
        retrain: retrainStatus,
      },
    });
  } catch (err) {
    console.error('Import CSV error:', err);
    return res.status(500).json({ message: 'Failed to import CSV' });
  }
};

module.exports = { importPriceCsv };