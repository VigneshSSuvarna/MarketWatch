// backend/services/commodityImageResolver.js
const fs = require('fs');
const path = require('path');

const WIKI_TITLES = {
  tomato: 'Tomato',
  potato: 'Potato',
  onion: 'Onion',
  rice: 'Rice',
  wheat: 'Wheat',
  'bengal gram': 'Chickpea',
  bhindi: 'Okra',
  okra: 'Okra',
  'bitter gourd': 'Momordica charantia',
  'bottle gourd': 'Calabash',
  brinjal: 'Eggplant',
  eggplant: 'Eggplant',
  cabbage: 'Cabbage',
  carrot: 'Carrot',
  cauliflower: 'Cauliflower',
  'green chilli': 'Chili pepper',
  maize: 'Maize',
  pumpkin: 'Pumpkin',
  radish: 'Radish',
  ragi: 'Eleusine coracana',
};

const REQUEST_HEADERS = {
  'User-Agent': 'MarketWatchApp/1.0 (https://localhost; contact@marketwatch.local)',
  Accept: 'application/json',
};

const LOCAL_CROPS_DIR = path.resolve(__dirname, '../../frontend/public/crops');

function slugifyCropName(cropName) {
  return String(cropName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function isReachableImage(url) {
  if (!url) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, {
      method: 'HEAD',
      headers: REQUEST_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return false;
    const contentType = String(res.headers.get('content-type') || '').toLowerCase();
    return contentType.startsWith('image/');
  } catch {
    return false;
  }
}

async function fetchWikipediaThumbnail(cropName) {
  const key = String(cropName || '').trim().toLowerCase();
  const queryTitle = WIKI_TITLES[key] || String(cropName || '').trim();
  if (!queryTitle) return '';

  const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
    queryTitle
  )}&prop=pageimages&format=json&pithumbsize=300&redirects=1`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(url, {
      headers: REQUEST_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return '';
    const data = await res.json();
    const pages = data?.query?.pages || {};
    const firstPage = Object.values(pages)[0];
    const thumbUrl = firstPage?.thumbnail?.source || '';
    if (!thumbUrl) return '';
    return (await isReachableImage(thumbUrl)) ? thumbUrl : '';
  } catch {
    return '';
  }
}

async function cacheImageLocally(cropName, remoteUrl) {
  const slug = slugifyCropName(cropName);
  if (!slug || !remoteUrl) return '';

  try {
    fs.mkdirSync(LOCAL_CROPS_DIR, { recursive: true });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(remoteUrl, {
      headers: REQUEST_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return '';
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length) return '';

    const filename = `${slug}.jpg`;
    fs.writeFileSync(path.join(LOCAL_CROPS_DIR, filename), buf);
    return `/crops/${filename}`;
  } catch {
    return '';
  }
}

async function resolveCommodityImage(cropName, { cacheLocally = true } = {}) {
  const key = String(cropName || '').trim().toLowerCase();
  if (!key) return '';

  const thumbUrl = await fetchWikipediaThumbnail(cropName);
  if (!thumbUrl) return '';

  if (cacheLocally) {
    const localPath = await cacheImageLocally(cropName, thumbUrl);
    if (localPath) return localPath;
  }

  return thumbUrl;
}

module.exports = {
  resolveCommodityImage,
  fetchWikipediaThumbnail,
  WIKI_TITLES,
};