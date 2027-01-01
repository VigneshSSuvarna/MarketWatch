const CATEGORY_HINTS = {
  // Vegetables
  tomato: 'Vegetables',
  onion: 'Vegetables',
  potato: 'Vegetables',
  brinjal: 'Vegetables',
  eggplant: 'Vegetables',
  cabbage: 'Vegetables',
  cauliflower: 'Vegetables',
  carrot: 'Vegetables',
  capsicum: 'Vegetables',
  'bell pepper': 'Vegetables',
  okra: 'Vegetables',
  bhindi: 'Vegetables',
  'lady finger': 'Vegetables',
  ladiesfinger: 'Vegetables',
  spinach: 'Vegetables',
  palak: 'Vegetables',
  radish: 'Vegetables',
  beetroot: 'Vegetables',
  cucumber: 'Vegetables',
  pumpkin: 'Vegetables',
  'bottle gourd': 'Vegetables',
  'bitter gourd': 'Vegetables',
  'ridge gourd': 'Vegetables',
  'snake gourd': 'Vegetables',
  beans: 'Vegetables',
  'french beans': 'Vegetables',
  'cluster beans': 'Vegetables',
  peas: 'Vegetables',
  'green peas': 'Vegetables',
  'sweet potato': 'Vegetables',
  drumstick: 'Vegetables',
  'green chilli': 'Vegetables',
  'green chillies': 'Vegetables',
  'coriander leaves': 'Vegetables',
  'curry leaves': 'Vegetables',
  ashgourd: 'Vegetables',
  'ash gourd': 'Vegetables',
  yam: 'Vegetables',
  colocasia: 'Vegetables',

  // Fruits
  apple: 'Fruits',
  banana: 'Fruits',
  mango: 'Fruits',
  orange: 'Fruits',
  papaya: 'Fruits',
  grapes: 'Fruits',
  pomegranate: 'Fruits',
  guava: 'Fruits',
  watermelon: 'Fruits',
  pineapple: 'Fruits',
  lemon: 'Fruits',
  lime: 'Fruits',
  sapota: 'Fruits',
  muskmelon: 'Fruits',

  // Grains
  rice: 'Grains',
  'basmati rice': 'Grains',
  paddy: 'Grains',
  wheat: 'Grains',
  maize: 'Grains',
  jowar: 'Grains',
  bajra: 'Grains',
  ragi: 'Grains',
  barley: 'Grains',
  oats: 'Grains',
  millet: 'Grains',
  sorghum: 'Grains',

  // Pulses
  'toor dal': 'Pulses',
  'tur dal': 'Pulses',
  arhar: 'Pulses',
  'arhar dal': 'Pulses',
  'moong dal': 'Pulses',
  'green gram': 'Pulses',
  'chana dal': 'Pulses',
  'bengal gram': 'Pulses',
  'kabuli chana': 'Pulses',
  chana: 'Pulses',
  'urad dal': 'Pulses',
  'black gram': 'Pulses',
  'masoor dal': 'Pulses',
  lentil: 'Pulses',
  rajma: 'Pulses',
  chickpea: 'Pulses',
  cowpea: 'Pulses',
  lobia: 'Pulses',
  'horse gram': 'Pulses',

  // Spices
  chilli: 'Spices',
  'dry chilli': 'Spices',
  'red chilli': 'Spices',
  turmeric: 'Spices',
  haldi: 'Spices',
  coriander: 'Spices',
  dhania: 'Spices',
  cumin: 'Spices',
  jeera: 'Spices',
  'black pepper': 'Spices',
  pepper: 'Spices',
  cardamom: 'Spices',
  elaichi: 'Spices',
  clove: 'Spices',
  cinnamon: 'Spices',
  ginger: 'Spices',
  garlic: 'Spices',
  fenugreek: 'Spices',
  methi: 'Spices',
  mustard: 'Spices',
  fennel: 'Spices',
  saunf: 'Spices',
  ajwain: 'Spices',
  tamarind: 'Spices',
  nutmeg: 'Spices',

  // Oilseeds
  groundnut: 'Oilseeds',
  peanut: 'Oilseeds',
  soybean: 'Oilseeds',
  soya: 'Oilseeds',
  sunflower: 'Oilseeds',
  sesame: 'Oilseeds',
  castor: 'Oilseeds',
  copra: 'Oilseeds',
  coconut: 'Oilseeds',
  'mustard seed': 'Oilseeds',
};

function inferCategory(commodityName = '', explicitCategory = '') {
  const cleanExplicit = String(explicitCategory || '').trim();
  if (cleanExplicit) return cleanExplicit;

  const lower = String(commodityName || '').trim().toLowerCase();
  if (!lower) return 'Other';
  if (CATEGORY_HINTS[lower]) return CATEGORY_HINTS[lower];

  if (
    lower.includes('dal') ||
    lower.includes('gram') ||
    lower.includes('pulse') ||
    lower.includes('lentil')
  ) {
    return 'Pulses';
  }
  if (
    lower.includes('rice') ||
    lower.includes('wheat') ||
    lower.includes('maize') ||
    lower.includes('paddy') ||
    lower.includes('millet') ||
    lower.includes('grain')
  ) {
    return 'Grains';
  }
  if (
    lower.includes('turmeric') ||
    lower.includes('cumin') ||
    lower.includes('pepper') ||
    lower.includes('cardamom') ||
    lower.includes('ginger') ||
    lower.includes('garlic') ||
    lower.includes('dry chilli') ||
    lower.includes('red chilli') ||
    lower.includes('spice')
  ) {
    return 'Spices';
  }
  if (
    lower.includes('gourd') ||
    lower.includes('spinach') ||
    lower.includes('beans') ||
    lower.includes('cabbage')
  ) {
    return 'Vegetables';
  }

  return 'Other';
}

module.exports = { CATEGORY_HINTS, inferCategory };
