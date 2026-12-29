'use strict';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' };

function detectImageExtension(bytes) {
  if (!Buffer.isBuffer(bytes)) bytes = Buffer.from(bytes);
  if (bytes.length < 12) return null;
  const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (bytes.subarray(0, 8).equals(pngSig)) return 'png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

function decodeEntities(text) {
  return String(text || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseJsonLdProduct(html) {
  const blocks = html.match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const block of blocks) {
    const inner = block.replace(/^<script[^>]*>/i, '').replace(/<\/script>$/i, '').trim();
    if (!/"@type"\s*:\s*"Product"/i.test(inner)) continue;
    try {
      const sanitized = inner.replace(/[\u0000-\u001f]+/g, ' ');
      return JSON.parse(sanitized);
    } catch {
      const strField = key => (inner.match(new RegExp(`"${key}"\\s*:\\s*"([^"]*)"`, 'i')) || [])[1] || '';
      const priceMatch = inner.match(/"price"\s*:\s*"?([0-9,]+(?:\.[0-9]+)?)"?/i);
      return {
        name: strField('name'),
        description: strField('description'),
        image: strField('image'),
        color: strField('color'),
        material: strField('material'),
        sku: strField('sku'),
        url: strField('url'),
        offers: priceMatch ? { price: priceMatch[1], priceCurrency: strField('priceCurrency') || 'USD' } : null,
      };
    }
  }
  return null;
}

function parseUsdAmount(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw !== 'string') return null;
  const num = Number(raw.replace(/[$,\s]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : null;
}

async function fetchWithRetry(url, opts, transport) {
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await transport(url, opts);
    } catch (err) {
      lastErr = err;
      if (attempt === 0) await new Promise(r => setTimeout(r, 800));
    }
  }
  throw lastErr;
}

async function fetchText(url, transport) {
  const res = await fetchWithRetry(url, { headers: HEADERS, signal: AbortSignal.timeout(15_000) }, transport);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.text();
}

async function downloadVerifiedImage(imageUrl, transport) {
  if (!imageUrl || !/^https:\/\//i.test(imageUrl)) {
    throw new Error(`Invalid HTTPS image URL: ${imageUrl}`);
  }
  const res = await fetchWithRetry(imageUrl, { headers: HEADERS, signal: AbortSignal.timeout(20_000) }, transport);
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading image ${imageUrl}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length < 100 || bytes.length > MAX_IMAGE_BYTES) {
    throw new Error(`Image size out of bounds (${bytes.length} bytes): ${imageUrl}`);
  }
  const ext = detectImageExtension(bytes);
  if (!ext) {
    throw new Error(`Unsupported or corrupted image magic bytes from ${imageUrl}`);
  }
  return { imageBytes: bytes, imageExt: ext };
}

async function extractWatchFromPrestigeTime(brand, reference, transport = fetch) {
  const searchUrl = `https://www.prestigetime.com/items.php?search=${encodeURIComponent(reference)}`;
  const searchHtml = await fetchText(searchUrl, transport);
  const dashRef = reference.replaceAll('.', '-');
  const brandSlug = escapeRegExp(String(brand || '').trim().replace(/\s+/g, '-'));
  const refSlug = escapeRegExp(dashRef);
  const linkRe = new RegExp(`https://www\\.prestigetime\\.com/${brandSlug}[^"'<>]*${refSlug}[^"'<>]*\\.html`, 'i');
  const match = searchHtml.match(linkRe);
  if (!match) {
    throw new Error(`PrestigeTime product page not found for ${brand} ${reference}`);
  }
  const productUrl = match[0];
  const html = await fetchText(productUrl, transport);
  const ld = parseJsonLdProduct(html) || {};

  const retailMatch = html.match(/Retail:\s*\$([0-9,]+(?:\.[0-9]{2})?)/i);
  const retailUsd = parseUsdAmount(retailMatch && retailMatch[1]);
  const offerPrice = ld.offers && (Array.isArray(ld.offers) ? ld.offers[0] && ld.offers[0].price : ld.offers.price);
  const dealerUsd = parseUsdAmount(offerPrice);

  const ogMatch = html.match(/property="og:image"[^>]*content="([^"]+)"/i) || html.match(/content="([^"]+)"[^>]*property="og:image"/i);
  const rawImageUrl = (ogMatch && ogMatch[1]) || (typeof ld.image === 'string' ? ld.image : Array.isArray(ld.image) ? ld.image[0] : '');
  let imageUrl = rawImageUrl;
  let downloaded;
  if (/_main(\.(?:jpg|jpeg|png|webp))$/i.test(rawImageUrl)) {
    const hdUrl = rawImageUrl.replace(/_main(\.(?:jpg|jpeg|png|webp))$/i, '$1');
    try {
      downloaded = await downloadVerifiedImage(hdUrl, transport);
      imageUrl = hdUrl;
    } catch {
      downloaded = await downloadVerifiedImage(rawImageUrl, transport);
    }
  } else {
    downloaded = await downloadVerifiedImage(rawImageUrl, transport);
  }
  const { imageBytes, imageExt } = downloaded;

  return {
    source: 'PrestigeTime',
    productUrl,
    retailUsd,
    dealerUsd,
    currency: 'USD',
    imageUrl,
    imageBytes,
    imageExt,
    rawTitle: decodeEntities(ld.name || ''),
    rawDescription: decodeEntities(ld.description || ''),
    material: decodeEntities(ld.material || ''),
    color: decodeEntities(ld.color || ''),
  };
}

module.exports = { detectImageExtension, extractWatchFromPrestigeTime, parseJsonLdProduct, fetchText, downloadVerifiedImage };
