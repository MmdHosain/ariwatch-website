'use strict';

const {
  extractWatchFromPrestigeTime,
  parseJsonLdProduct,
  fetchText,
  downloadVerifiedImage,
} = require('./prestigetime.cjs');

function decodeEntities(text) {
  return String(text || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseUsd(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw !== 'string') return null;
  const num = Number(raw.replace(/[$,\s]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : null;
}

async function extractWatchFromWatchMaxx(seedItem, transport = fetch) {
  const productUrl = seedItem.sourceUrl;
  if (!productUrl) throw new Error(`Missing sourceUrl for WatchMaxx item ${seedItem.reference}`);
  const html = await fetchText(productUrl, transport);
  const ld = parseJsonLdProduct(html) || {};
  const offerPrice = ld.offers && (Array.isArray(ld.offers) ? ld.offers[0] && ld.offers[0].price : ld.offers.price);
  const dealerUsd = parseUsd(offerPrice);
  const retailUsd = seedItem.fallbackRetailUsd || dealerUsd;
  const rawImg = typeof ld.image === 'string' ? ld.image : Array.isArray(ld.image) ? ld.image[0] : '';
  if (!rawImg) throw new Error(`Missing image in WatchMaxx JSON-LD for ${seedItem.reference}`);

  const hdImg = rawImg.includes('/w_650,h_800,c_pad/')
    ? rawImg.replace('/w_650,h_800,c_pad/', '/w_1200,h_1500,c_pad/')
    : rawImg;
  let imageUrl = hdImg;
  let downloaded;
  try {
    downloaded = await downloadVerifiedImage(hdImg, transport);
  } catch {
    imageUrl = rawImg;
    downloaded = await downloadVerifiedImage(rawImg, transport);
  }

  return {
    source: 'WatchMaxx',
    productUrl,
    retailUsd,
    dealerUsd,
    currency: 'USD',
    imageUrl,
    imageBytes: downloaded.imageBytes,
    imageExt: downloaded.imageExt,
    rawTitle: decodeEntities(ld.name || ''),
    rawDescription: decodeEntities(ld.description || ''),
    material: '',
    color: '',
  };
}

async function extractWatchFromShopify(seedItem, transport = fetch) {
  const host = seedItem.shopifyHost;
  const query = seedItem.shopifyQuery || seedItem.reference;
  const url = `https://${host}/search/suggest.json?q=${encodeURIComponent(query)}&resources[type]=product`;
  const text = await fetchText(url, transport);
  const data = JSON.parse(text);
  const products = (data && data.resources && data.resources.results && data.resources.results.products) || [];
  if (!products.length) throw new Error(`No Shopify product found on ${host} for "${query}"`);

  const product = seedItem.shopifyHandle
    ? products.find(p => p.handle === seedItem.shopifyHandle) || products[0]
    : products[0];

  const priceUsd = parseUsd(product.price);
  const retailUsd = seedItem.fallbackRetailUsd || priceUsd;
  let imageUrl = String(product.image || '');
  if (imageUrl.startsWith('//')) imageUrl = `https:${imageUrl}`;
  const downloaded = await downloadVerifiedImage(imageUrl, transport);
  const productUrl = `https://${host}${String(product.url || '').split('?')[0]}`;

  return {
    source: seedItem.sourceLabel || host,
    productUrl,
    retailUsd,
    dealerUsd: priceUsd,
    currency: 'USD',
    imageUrl,
    imageBytes: downloaded.imageBytes,
    imageExt: downloaded.imageExt,
    rawTitle: decodeEntities(product.title || ''),
    rawDescription: '',
    material: '',
    color: '',
  };
}

async function extractWatch(seedItem, transport = fetch) {
  const extractor = (seedItem.extractor || 'prestigetime').toLowerCase();
  if (extractor === 'watchmaxx') return extractWatchFromWatchMaxx(seedItem, transport);
  if (extractor === 'shopify') return extractWatchFromShopify(seedItem, transport);
  return extractWatchFromPrestigeTime(seedItem.brand, seedItem.reference, transport);
}

module.exports = { extractWatch, extractWatchFromWatchMaxx, extractWatchFromShopify };
