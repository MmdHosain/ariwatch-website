'use strict';

const MAX_WATCH_PRICE_TOMAN = 1_000_000_000_000;
const MAX_COMPARISON_PRICE_TOMAN = 10_000_000_000;

function roundLuxuryToman(amount) {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(`Invalid Toman amount to round: ${amount}`);
  }
  const step = amount < 50_000_000
    ? 500_000
    : amount < 300_000_000
      ? 1_000_000
      : amount < 1_500_000_000
        ? 5_000_000
        : 10_000_000;
  return roundToman(amount, step);
}

function roundToman(amount, roundTo = 'auto') {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(`Invalid Toman amount to round: ${amount}`);
  }
  if (roundTo === 'auto' || roundTo === undefined || roundTo === null) {
    return roundLuxuryToman(amount);
  }
  const step = Number.isFinite(roundTo) && roundTo > 1 ? Math.round(roundTo) : 1;
  const rounded = step > 1 ? Math.round(amount / step) * step : Math.round(amount);
  const safe = Math.max(step > 1 ? step : 1, rounded);
  if (!Number.isSafeInteger(safe) || safe > MAX_WATCH_PRICE_TOMAN) {
    throw new Error(`Rounded Toman price out of safe range: ${safe}`);
  }
  return safe;
}

function buildSku(seedItem) {
  const raw = seedItem.sku
    ? String(seedItem.sku).trim().toUpperCase()
    : `${String(seedItem.brand).toUpperCase().replace(/[^A-Z0-9]+/g, '-')}-${String(seedItem.reference).trim().toUpperCase()}`;
  if (!/^[A-Z0-9][A-Z0-9._-]*$/.test(raw) || raw.length > 100) {
    throw new Error(`Invalid generated SKU: ${raw}`);
  }
  return raw;
}

function buildImageFilename(sku, ext) {
  const cleanExt = ext === 'jpeg' ? 'jpg' : String(ext || 'jpg').toLowerCase();
  const base = sku.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').slice(0, 90);
  const filename = `${base}.${cleanExt}`;
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}\.(png|jpg|jpeg|webp)$/i.test(filename)) {
    throw new Error(`Invalid image filename: ${filename}`);
  }
  return filename;
}

function isValidHttpsUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

function formatNum(num) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(num));
}

function clampText(text, max) {
  return String(text || '').trim().slice(0, max);
}

function buildDescription(seedItem) {
  const introFa = seedItem.descriptionFa || `ساعت مچی اورجینال ${seedItem.brand} مدل ${seedItem.reference} همراه با جعبه، مدارک و گارانتی بین‌المللی معتبر.`;
  const introEn = seedItem.descriptionEn || `Authentic ${seedItem.brand} timepiece (Ref. ${seedItem.reference}) supplied with original box, papers, and international warranty.`;
  return clampText([introFa, introEn].filter(Boolean).join('\n\n'), 5000);
}

function buildFeatures(seedItem, extracted) {
  if (seedItem.features && String(seedItem.features).trim()) {
    return clampText(seedItem.features, 5000);
  }
  const lines = [
    `برند / Brand: ${seedItem.brand}`,
    `شماره رفرنس / Reference: ${seedItem.reference}`,
    extracted.material ? `جنس قاب / Material: ${extracted.material}` : '',
    extracted.color ? `رنگ صفحه / Dial Color: ${extracted.color}` : '',
    'اصالت / Authenticity: اورجینال سوئیس با جعبه و مدارک کامل',
  ].filter(Boolean);
  return clampText(lines.join('\n'), 5000);
}

function pushComparison(list, entry) {
  if (!entry || !entry.source || !isValidHttpsUrl(entry.url)) return;
  const priceToman = Math.round(Number(entry.priceToman));
  if (!Number.isSafeInteger(priceToman) || priceToman <= 0 || priceToman > MAX_COMPARISON_PRICE_TOMAN) return;
  list.push({
    source: clampText(entry.source, 120),
    url: entry.url,
    priceToman,
    ...(entry.note ? { note: entry.note } : {}),
  });
}

function buildPricedWatch(seedItem, extracted, fx, options = {}) {
  const marginPercent = Number(options.marginPercent || 0);
  const roundTo = options.roundTo === undefined ? 'auto' : options.roundTo;
  const currency = (seedItem.currency || extracted.currency || 'USD').toUpperCase();
  const fxRate = fx && fx.ratesToman && fx.ratesToman[currency];
  if (!(fxRate > 0)) throw new Error(`Missing FX rate for currency ${currency}`);

  const baseUsd = extracted.retailUsd || seedItem.fallbackRetailUsd;
  if (!(baseUsd > 0)) throw new Error(`Missing official retail price for ${seedItem.reference}`);

  const exactToman = baseUsd * fxRate * (1 + marginPercent / 100);
  const priceToman = roundToman(exactToman, roundTo);
  const sku = buildSku(seedItem);
  const imageFilename = buildImageFilename(sku, extracted.imageExt);
  const category = ['original', 'highcopy', 'custom'].includes(seedItem.category) ? seedItem.category : 'original';
  const defaultStock = category === 'original' && priceToman > 100_000_000 ? 1 : 2;
  const stockQuantity = Number.isInteger(seedItem.stockQuantity) && seedItem.stockQuantity >= 0 ? seedItem.stockQuantity : defaultStock;

  const comparisons = [];
  const dealerUsd = extracted.dealerUsd || null;
  const dealerToman = dealerUsd ? roundToman(dealerUsd * fxRate, 1) : null;
  if (dealerToman && extracted.productUrl) {
    pushComparison(comparisons, {
      source: `${extracted.source || 'Global Dealer'} (USD->IRT)`,
      url: extracted.productUrl,
      priceToman: dealerToman,
      note: `$${formatNum(dealerUsd)} × ${formatNum(fxRate)}`,
    });
  }

  const wallexUsdt = fx.benchmarks && fx.benchmarks.wallexUsdtToman;
  const usdtBenchmarkToman = wallexUsdt ? roundToman(baseUsd * wallexUsdt, 1) : null;
  if (usdtBenchmarkToman && seedItem.officialUrl) {
    pushComparison(comparisons, {
      source: `${String(seedItem.brand).toUpperCase()} Official MSRP (USDT Rate Benchmark)`,
      url: seedItem.officialUrl,
      priceToman: usdtBenchmarkToman,
      note: `$${formatNum(baseUsd)} × ${formatNum(wallexUsdt)}`,
    });
  }

  if (Array.isArray(seedItem.extraObservations)) {
    for (const obs of seedItem.extraObservations) pushComparison(comparisons, obs);
  }

  const dealerDiffToman = dealerToman ? priceToman - dealerToman : null;
  const dealerDiffPercent = dealerToman ? Number((((priceToman - dealerToman) / dealerToman) * 100).toFixed(2)) : null;

  return {
    sku,
    brand: seedItem.brand,
    reference: seedItem.reference,
    name: clampText(seedItem.name || extracted.rawTitle, 255),
    description: buildDescription(seedItem),
    features: buildFeatures(seedItem, extracted),
    category,
    stockQuantity,
    priceToman,
    retailUsd: baseUsd,
    dealerUsd,
    dealerToman,
    usdtBenchmarkToman,
    dealerDiffToman,
    dealerDiffPercent,
    fxRate,
    currency,
    marginPercent,
    imageFilename,
    imageExt: extracted.imageExt,
    imageBytes: extracted.imageBytes,
    sourceImageUrl: extracted.imageUrl,
    sourceUrl: extracted.productUrl,
    officialUrl: seedItem.officialUrl || extracted.productUrl,
    comparisons,
  };
}

module.exports = { roundToman, roundLuxuryToman, buildSku, buildImageFilename, buildPricedWatch };
