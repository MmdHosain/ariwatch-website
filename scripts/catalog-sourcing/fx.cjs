'use strict';

const TGJU_URL = 'https://call1.tgju.org/ajax.json';
const WALLEX_URL = 'https://api.wallex.ir/v1/markets';

function parseFormattedNumber(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw !== 'string') return NaN;
  const cleaned = raw.replace(/[,\s_]/g, '').trim();
  if (!cleaned) return NaN;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

function validateOverride(value, label) {
  if (value === undefined || value === null || value === '') return null;
  const num = parseFormattedNumber(String(value));
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error(`Invalid ${label} override: ${value}`);
  }
  return Math.round(num);
}

async function fetchJson(url, transport) {
  const res = await transport(url, {
    headers: { 'User-Agent': 'AriWatch-CatalogSourcing/1.0', Accept: 'application/json' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return res.json();
}

async function readTgju(transport) {
  const data = await fetchJson(TGJU_URL, transport);
  const current = data && data.current;
  if (!current) throw new Error('TGJU response missing current field');
  const usdRial = parseFormattedNumber(current.price_dollar_rl && current.price_dollar_rl.p);
  const eurRial = parseFormattedNumber(current.price_eur && current.price_eur.p);
  const chfRial = parseFormattedNumber(current.price_chf && current.price_chf.p);
  if (!(usdRial > 0)) throw new Error('TGJU USD rial rate missing or invalid');
  return {
    usdToman: Math.round(usdRial / 10),
    eurToman: eurRial > 0 ? Math.round(eurRial / 10) : null,
    chfToman: chfRial > 0 ? Math.round(chfRial / 10) : null,
    timestamp: (current.price_dollar_rl && current.price_dollar_rl.ts) || new Date().toISOString(),
  };
}

async function readWallex(transport) {
  const data = await fetchJson(WALLEX_URL, transport);
  const stats = data && data.result && data.result.symbols && data.result.symbols.USDTTMN && data.result.symbols.USDTTMN.stats;
  const lastPrice = parseFormattedNumber(stats && stats.lastPrice);
  if (!(lastPrice > 0)) throw new Error('Wallex USDTTMN rate missing or invalid');
  // Wallex USDTTMN is already quoted in Iranian Toman (do not divide by 10).
  return { usdtToman: Math.round(lastPrice) };
}

async function fetchLiveFxRates({ usdOverride, eurOverride, chfOverride, transport = fetch } = {}) {
  const manualUsd = validateOverride(usdOverride, 'USD');
  const manualEur = validateOverride(eurOverride, 'EUR');
  const manualChf = validateOverride(chfOverride, 'CHF');

  let tgju = null;
  let wallex = null;
  const errors = [];

  try {
    tgju = await readTgju(transport);
  } catch (err) {
    errors.push(`TGJU: ${err.message}`);
  }

  try {
    wallex = await readWallex(transport);
  } catch (err) {
    errors.push(`Wallex: ${err.message}`);
  }

  const usd = manualUsd || (tgju && tgju.usdToman) || (wallex && wallex.usdtToman) || null;
  if (!usd) {
    throw new Error(`Unable to determine USD/Toman rate (${errors.join('; ')})`);
  }

  const primarySource = manualUsd
    ? 'manual-override'
    : tgju && tgju.usdToman
      ? 'tgju'
      : 'wallex-usdt-fallback';

  return {
    primarySource,
    fetchedAt: (tgju && tgju.timestamp) || new Date().toISOString(),
    ratesToman: {
      USD: usd,
      EUR: manualEur || (tgju && tgju.eurToman) || null,
      CHF: manualChf || (tgju && tgju.chfToman) || null,
    },
    benchmarks: {
      tgjuUsdToman: tgju ? tgju.usdToman : null,
      wallexUsdtToman: wallex ? wallex.usdtToman : null,
    },
    warnings: errors,
  };
}

module.exports = { fetchLiveFxRates, parseFormattedNumber };
