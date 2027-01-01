const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const Commodity = require('../models/Commodity');
const { inferCategory } = require('../utils/commodityCategories');

const isConfirm = process.argv.includes('--confirm');

async function main() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is not set in backend/.env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  const commodities = await Commodity.find({}).lean();

  const changes = [];
  for (const doc of commodities) {
    const inferred = inferCategory(doc.name, '');
    if (String(doc.category || '') !== inferred) {
      changes.push({
        _id: doc._id,
        name: doc.name,
        from: doc.category || '(empty)',
        to: inferred,
      });
    }
  }

  console.log('\n=== MarketWatch Category Correction ===');
  console.log(`Mode: ${isConfirm ? 'EXECUTE (--confirm)' : 'DRY RUN (no changes written)'}`);
  console.log(`Total commodities inspected: ${commodities.length}`);
  console.log(`Records needing update: ${changes.length}`);
  for (const c of changes) {
    console.log(`  - ${c.name}: "${c.from}" -> "${c.to}"`);
  }

  if (!isConfirm || changes.length === 0) {
    await mongoose.disconnect();
    return;
  }

  const backupDir = path.join(__dirname, 'backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupDir, `fix-categories-backup-${stamp}.json`);
  fs.writeFileSync(
    backupPath,
    JSON.stringify({ exportedAt: new Date().toISOString(), changes }, null, 2),
    'utf-8'
  );
  console.log(`Backup written to ${backupPath}`);

  for (const c of changes) {
    await Commodity.updateOne({ _id: c._id }, { $set: { category: c.to } });
  }

  console.log(`Updated ${changes.length} commodity categories.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('fix-categories script failed:', err);
  process.exit(1);
});
