const { parse } = require('csv-parse/sync');

const DATE_ALIASES = ['date', 'arrival_date', 'price_date', 'reported_date', 'timestamp'];
const COMMODITY_ALIASES = ['commodity', 'commodity_name', 'crop', 'item'];
const MARKET_ALIASES = ['market', 'market_name', 'mandi', 'center', 'district'];
const MODAL_ALIASES = [
  'modal_price',
  'modalprice',
  'modal_price_rs_quintal',
  'price',
  'modal',
  'avg_price',
  'close',
];
const MIN_ALIASES = ['min_price', 'minprice', 'min_price_rs_quintal', 'min', 'low_price'];
const MAX_ALIASES = ['max_price', 'maxprice', 'max_price_rs_quintal', 'max', 'high_price'];
const CATEGORY_ALIASES = ['category', 'group', 'commodity_group'];
const UNIT_ALIASES = ['unit', 'price_unit'];

const CATEGORY_HINTS = {
  tomato: 'Vegetables',
  onion: 'Vegetables',
  potato: 'Vegetables',
  brinjal: 'Vegetables',
  cabbage: 'Vegetables',
  cauliflower: 'Vegetables',
  carrot: 'Vegetables',
  rice: 'Grains',
  'basmati rice': 'Grains',
  wheat: 'Grains',
  maize: 'Grains',
  jowar: 'Grains',
  bajra: 'Grains',
  'toor dal': 'Pulses',
  'moong dal': 'Pulses',
  'chana dal': 'Pulses',
  lentil: 'Pulses',
  gram: 'Pulses',
};

const normalizeKey = (key) =>
  String(key || '')
    .replace(/^\uFEFF/, '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

const pickValue = (rowMap, aliases) => {
  for (const alias of aliases) {
    if (Object.prototype.hasOwnProperty.call(rowMap, alias)) {
      const val = rowMap[alias];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        return String(val).trim().replace(/^['"]+|['"]+$/g, '').trim();
      }
    }
  }
  return '';
};

const parseNumber = (raw) => {
  if (raw === undefined || raw === null) return NaN;
  const cleaned = String(raw).replace(/[₹,\s]/g, '').trim();
  if (!cleaned) return NaN;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
};

const parseDate = (raw) => {
  if (!raw) return null;
  const str = String(raw).trim();

  const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    const d = new Date(Date.UTC(year, month - 1, day));
    if (!Number.isNaN(d.getTime()) && d.getUTCMonth() === month - 1) {
      return d;
    }
  }

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
};

const inferCategory = (commodityName, explicitCategory) => {
  if (explicitCategory) return explicitCategory;
  const lower = commodityName.toLowerCase();
  if (CATEGORY_HINTS[lower]) return CATEGORY_HINTS[lower];
  if (lower.includes('dal') || lower.includes('gram') || lower.includes('pulse') || lower.includes('lentil')) {
    return 'Pulses';
  }
  if (lower.includes('rice') || lower.includes('wheat') || lower.includes('maize') || lower.includes('grain')) {
    return 'Grains';
  }
  return 'Vegetables';
};

function parsePriceCsv(csvInput) {
  const rawContent = Buffer.isBuffer(csvInput) ? csvInput.toString('utf-8') : String(csvInput || '');

  const records = parse(rawContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });

  const errors = [];
  const groupMap = new Map();
  let validRows = 0;

  records.forEach((rawRow, idx) => {
    const rowNum = idx + 2;
    const rowMap = {};
    for (const [k, v] of Object.entries(rawRow || {})) {
      const normK = normalizeKey(k);
      if (normK) rowMap[normK] = v;
    }

    const commodity = pickValue(rowMap, COMMODITY_ALIASES);
    const market = pickValue(rowMap, MARKET_ALIASES);
    const dateStr = pickValue(rowMap, DATE_ALIASES);
    const modalRaw = pickValue(rowMap, MODAL_ALIASES);
    const minRaw = pickValue(rowMap, MIN_ALIASES);
    const maxRaw = pickValue(rowMap, MAX_ALIASES);
    const explicitCategory = pickValue(rowMap, CATEGORY_ALIASES);
    const unit = pickValue(rowMap, UNIT_ALIASES) || 'Quintal';

    if (!commodity) {
      errors.push({ row: rowNum, reason: 'Missing commodity name' });
      return;
    }
    if (!market) {
      errors.push({ row: rowNum, reason: `Missing market name for "${commodity}"` });
      return;
    }

    const parsedDate = parseDate(dateStr);
    if (!parsedDate) {
      errors.push({
        row: rowNum,
        reason: `Invalid or missing date ("${dateStr || ''}") for ${commodity} @ ${market}`,
      });
      return;
    }

    const modalPrice = parseNumber(modalRaw);
    if (!Number.isFinite(modalPrice) || modalPrice <= 0) {
      errors.push({
        row: rowNum,
        reason: `Invalid modal price ("${modalRaw || ''}") for ${commodity} @ ${market}`,
      });
      return;
    }

    let minPrice = parseNumber(minRaw);
    let maxPrice = parseNumber(maxRaw);

    if (!Number.isFinite(minPrice) || minPrice <= 0) {
      minPrice = modalPrice;
    }
    if (!Number.isFinite(maxPrice) || maxPrice <= 0) {
      maxPrice = modalPrice;
    }
    if (minPrice > maxPrice) {
      const temp = minPrice;
      minPrice = maxPrice;
      maxPrice = temp;
    }

    const category = inferCategory(commodity, explicitCategory);
    const groupKey = `${commodity.toLowerCase()}||${market.toLowerCase()}`;

    if (!groupMap.has(groupKey)) {
      groupMap.set(groupKey, {
        commodity,
        category,
        unit,
        market,
        records: [],
      });
    }

    groupMap.get(groupKey).records.push({
      date: parsedDate,
      modalPrice,
      minPrice,
      maxPrice,
    });
    validRows += 1;
  });

  const groups = [...groupMap.values()].map((g) => ({
    ...g,
    records: g.records.sort((a, b) => a.date - b.date),
  }));

  return {
    groups,
    totalRows: records.length,
    validRows,
    skippedRows: records.length - validRows,
    errors: errors.slice(0, 50),
  };
}

module.exports = { parsePriceCsv };
