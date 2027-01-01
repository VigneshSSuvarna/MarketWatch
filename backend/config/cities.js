const ALLOWED_CITIES = ['Bengaluru', 'Mysuru', 'Hyderabad', 'Chennai'];

const EXCLUDED_TERMS = ['bangalore rural', 'bengaluru rural'];

// Canonical city aliases (district or market exact match)
const CITY_ALIASES = {
  bengaluru: 'Bengaluru',
  bangalore: 'Bengaluru',
  'bengaluru urban': 'Bengaluru',
  'bangalore urban': 'Bengaluru',
  mysuru: 'Mysuru',
  mysore: 'Mysuru',
  hyderabad: 'Hyderabad',
  chennai: 'Chennai',
};

// Explicit mandi / APMC yard names mapped to each canonical city
const CITY_MANDIS = {
  Bengaluru: [
    'bengaluru',
    'bangalore',
    'binny mill',
    'binny mill (f&v)',
    'binny mill (f&v), bangalore',
    'yeshwanthpur',
    'yeshwanthpur apmc',
    'kalasipalya',
    'k.r. market',
    'kr market',
    'madiwala',
    'singena agrahara',
    'dasarahalli',
  ],
  Mysuru: [
    'mysuru',
    'mysore',
    'bandipalya',
    'mysore (bandipalya)',
    'mysuru (bandipalya)',
    'devaraja market',
  ],
  Hyderabad: [
    'hyderabad',
    'bowenpally',
    'bowenpally market',
    'gudimalkapur',
    'monda market',
    'gaddiannaram',
    'erragadda',
    'madannapet',
    'malakpet',
    'mehdipatnam',
    'kukatpally',
    'l.b. nagar',
    'lb nagar',
    'mahboob mansion',
  ],
  Chennai: [
    'chennai',
    'koyambedu',
    'koyambedu wholesale market',
    'thirumazhisai',
    'madhavaram',
    'ambattur',
  ],
};

const MANDI_TO_CITY = new Map();
for (const [city, mandis] of Object.entries(CITY_MANDIS)) {
  for (const mandi of mandis) {
    MANDI_TO_CITY.set(mandi.trim().toLowerCase(), city);
  }
}

function normalizeText(value) {
  return String(value || '').trim().toLowerCase();
}

function isExcludedLocation(value) {
  const norm = normalizeText(value);
  if (!norm) return false;
  return EXCLUDED_TERMS.some((term) => norm.includes(term));
}

/**
 * Resolves a record's { market, district } to one of the 4 allowed canonical cities,
 * or returns null if not allowed (e.g., Bangalore Rural or any other city/district).
 */
function resolveAllowedCity({ market = '', district = '' } = {}) {
  const normMarket = normalizeText(market);
  const normDistrict = normalizeText(district);

  if (isExcludedLocation(normMarket) || isExcludedLocation(normDistrict)) {
    return null;
  }

  if (normMarket && MANDI_TO_CITY.has(normMarket)) {
    return MANDI_TO_CITY.get(normMarket);
  }

  if (normMarket && CITY_ALIASES[normMarket]) {
    return CITY_ALIASES[normMarket];
  }

  if (normDistrict && CITY_ALIASES[normDistrict]) {
    return CITY_ALIASES[normDistrict];
  }

  return null;
}

function isAllowedMarket(marketName, district = '') {
  return Boolean(resolveAllowedCity({ market: marketName, district }));
}

function filterAllowedMarkets(markets = []) {
  return (Array.isArray(markets) ? markets : []).filter((m) =>
    isAllowedMarket(m?.marketName)
  );
}

function filterAllowedHistory(history = []) {
  return (Array.isArray(history) ? history : []).filter((h) =>
    isAllowedMarket(h?.marketName)
  );
}

module.exports = {
  ALLOWED_CITIES,
  CITY_ALIASES,
  CITY_MANDIS,
  resolveAllowedCity,
  isAllowedMarket,
  filterAllowedMarkets,
  filterAllowedHistory,
};
