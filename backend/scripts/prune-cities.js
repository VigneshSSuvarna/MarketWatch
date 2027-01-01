const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const Commodity = require('../models/Commodity');
const Alert = require('../models/Alert');
const User = require('../models/User');
const { isAllowedMarket } = require('../config/cities');

const isConfirm = process.argv.includes('--confirm');

async function main() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is not set in backend/.env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  const [commodities, alerts, users] = await Promise.all([
    Commodity.find({}).lean(),
    Alert.find({}).lean(),
    User.find({}, 'email watchlist hiddenCommodities').lean(),
  ]);

  const keptMandis = new Set();
  const removedMandis = new Set();

  let cropsToRemove = 0;
  let cropsToTrim = 0;
  let historyRowsToRemove = 0;

  for (const doc of commodities) {
    const markets = Array.isArray(doc.markets) ? doc.markets : [];
    const history = Array.isArray(doc.history) ? doc.history : [];

    const allowedMarkets = [];
    for (const m of markets) {
      if (isAllowedMarket(m.marketName)) {
        keptMandis.add(m.marketName);
        allowedMarkets.push(m);
      } else if (m.marketName) {
        removedMandis.add(m.marketName);
      }
    }

    let removedHistForDoc = 0;
    for (const h of history) {
      if (isAllowedMarket(h.marketName)) {
        keptMandis.add(h.marketName);
      } else {
        if (h.marketName) removedMandis.add(h.marketName);
        removedHistForDoc += 1;
      }
    }

    historyRowsToRemove += removedHistForDoc;

    if (allowedMarkets.length === 0) {
      cropsToRemove += 1;
    } else if (allowedMarkets.length < markets.length || removedHistForDoc > 0) {
      cropsToTrim += 1;
    }
  }

  const alertsToRemove = alerts.filter((a) => !isAllowedMarket(a.marketName));
  let watchlistEntriesToRemove = 0;
  for (const u of users) {
    for (const w of u.watchlist || []) {
      if (w.market && !isAllowedMarket(w.market)) {
        watchlistEntriesToRemove += 1;
      }
    }
  }

  console.log('\n=== MarketWatch City Prune Summary ===');
  console.log(`Mode: ${isConfirm ? 'EXECUTE (--confirm)' : 'DRY RUN (no changes written)'}`);
  console.log(`Kept mandis (${keptMandis.size}):`, [...keptMandis].sort());
  console.log(`Removed mandis (${removedMandis.size}):`, [...removedMandis].sort());
  console.log(`Crops to remove completely (0 allowed mandis): ${cropsToRemove}`);
  console.log(`Crops to trim (partial non-allowed mandis/history): ${cropsToTrim}`);
  console.log(`History rows to remove: ${historyRowsToRemove}`);
  console.log(`Alerts to remove: ${alertsToRemove.length}`);
  console.log(`Watchlist entries to remove: ${watchlistEntriesToRemove}`);

  if (!isConfirm) {
    console.log('\nDry run complete. Re-run with --confirm to export backup and apply.');
    await mongoose.disconnect();
    return;
  }

  const backupDir = path.join(__dirname, 'backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupDir, `prune-cities-backup-${stamp}.json`);
  fs.writeFileSync(
    backupPath,
    JSON.stringify({ exportedAt: new Date().toISOString(), commodities, alerts, users }, null, 2),
    'utf-8'
  );
  console.log(`Backup written to ${backupPath}`);

  const removedCommodityIds = [];
  for (const doc of commodities) {
    const allowedMarkets = (doc.markets || []).filter((m) => isAllowedMarket(m.marketName));
    const allowedHistory = (doc.history || []).filter((h) => isAllowedMarket(h.marketName));
    if (allowedMarkets.length === 0) {
      removedCommodityIds.push(doc._id);
      await Commodity.deleteOne({ _id: doc._id });
    } else if (
      allowedMarkets.length !== (doc.markets || []).length ||
      allowedHistory.length !== (doc.history || []).length
    ) {
      await Commodity.updateOne(
        { _id: doc._id },
        { $set: { markets: allowedMarkets, history: allowedHistory } }
      );
    }
  }

  if (alertsToRemove.length > 0) {
    await Alert.deleteMany({ _id: { $in: alertsToRemove.map((a) => a._id) } });
  }

  for (const u of users) {
    const filteredWatchlist = (u.watchlist || []).filter((w) => {
      if (removedCommodityIds.some((id) => String(id) === String(w.commodity))) return false;
      if (w.market && !isAllowedMarket(w.market)) return false;
      return true;
    });
    if (filteredWatchlist.length !== (u.watchlist || []).length) {
      await User.updateOne({ _id: u._id }, { $set: { watchlist: filteredWatchlist } });
    }
  }

  console.log('Prune applied successfully.');
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Prune script failed:', err);
  process.exit(1);
});
