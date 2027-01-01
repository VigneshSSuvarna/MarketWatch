// backend/services/commodityImageResolver.js
const fs = require('fs');
const path = require('path');

function parseWikiTitlesEnv() {
  const raw = process.env.WIKI_TITLES_JSON;
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed)
        .filter(([k, v]) => typeof k === 'string' && typeof v === 'string')
        .map(([k, v]) => [k.trim().toLowerCase(), v.trim()])
    );
  } catch {
    return {};
  }
}

function getRequestHeaders() {
  return {
    'User-Agent':
      process.env.WIKI_USER_AGENT ||
      process.env.APP_USER_AGENT ||
      'Mozilla/5.0',
    Accept: 'application/json',
  };
}

function getLocalCropsDir(overrideDir) {
  if (overrideDir) return path.resolve(overrideDir);
  if (process.env.CROPS_DIR) return path.resolve(process.env.CROPS_DIR);
  return '';
}

function slugifyCropName(cropName) {
  return String(cropName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function isReachableImage(url, headers = getRequestHeaders()) {
  if (!url) return false;
  try {
    const res = await fetchWithTimeout(url, { method: 'HEAD', headers }, 3500);
    if (!res.ok) return false;
    const contentType = String(res.headers.get('content-type') || '').toLowerCase();
    return contentType.startsWith('image/');
  } catch {
    return false;
  }
}

async function fetchWikipediaThumbnail(cropName, { wikiTitles = parseWikiTitlesEnv() } = {}) {
  const key = String(cropName || '').trim().toLowerCase();
  const queryTitle = wikiTitles[key] || String(cropName || '').trim();
  if (!queryTitle) return '';

  const baseApiUrl =
    process.env.WIKI_API_URL || 'https://en.wikipedia.org/w/api.php';
  const url = `${baseApiUrl}?action=query&titles=${encodeURIComponent(
    queryTitle
  )}&prop=pageimages&format=json&pithumbsize=300&redirects=1`;

  try {
    const headers = getRequestHeaders();
    const res = await fetchWithTimeout(url, { headers }, 4500);
    if (!res.ok) return '';

    const data = await res.json();
    const pages = data?.query?.pages || {};
    const firstPage = Object.values(pages)[0];
    const thumbUrl = firstPage?.thumbnail?.source || '';
    if (!thumbUrl) return '';

    return (await isReachableImage(thumbUrl, headers)) ? thumbUrl : '';
  } catch {
    return '';
  }
}

async function cacheImageLocally(cropName, remoteUrl, { cropsDir } = {}) {
  const slug = slugifyCropName(cropName);
  const resolvedDir = getLocalCropsDir(cropsDir);
  if (!slug || !remoteUrl || !resolvedDir) return '';

  try {
    const res = await fetchWithTimeout(
      remoteUrl,
      { headers: getRequestHeaders() },
      5000
    );
    if (!res.ok) return '';

    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length) return '';

    fs.mkdirSync(resolvedDir, { recursive: true });
    const filename = `${slug}.jpg`;
    fs.writeFileSync(path.join(resolvedDir, filename), buf);

    const publicPrefix = (process.env.CROPS_PUBLIC_PATH || '/crops').replace(/\/+$/, '');
    return `${publicPrefix}/${filename}`;
  } catch {
    return '';
  }
}

async function resolveCommodityImage(
  cropName,
  { cacheLocally = true, cropsDir, wikiTitles } = {}
) {
  const key = String(cropName || '').trim().toLowerCase();
  if (!key) return '';

  const thumbUrl = await fetchWikipediaThumbnail(cropName, { wikiTitles });
  if (!thumbUrl) return '';

  if (cacheLocally) {
    const localPath = await cacheImageLocally(cropName, thumbUrl, { cropsDir });
    if (localPath) return localPath;
  }

  return thumbUrl;
}

module.exports = {
  resolveCommodityImage,
  fetchWikipediaThumbnail,
};
