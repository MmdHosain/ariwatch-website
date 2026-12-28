#!/usr/bin/env node
'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { fetchLiveFxRates } = require('./fx.cjs');
const { extractWatchFromPrestigeTime } = require('./extractors/prestigetime.cjs');
const { loadRootEnv } = require('./env.cjs');

loadRootEnv();

const GOOGLE_QUERIES = [
  { q: 'خرید ساعت امگا', brand: 'Omega', lang: 'fa', gl: 'ir' },
  { q: 'خرید ساعت تیسوت', brand: 'Tissot', lang: 'fa', gl: 'ir' },
  { q: 'خرید ساعت سیکو', brand: 'Seiko', lang: 'fa', gl: 'ir' },
  { q: 'خرید ساعت لونژین', brand: 'Longines', lang: 'fa', gl: 'ir' },
  { q: 'خرید ساعت رولکس', brand: 'Rolex', lang: 'fa', gl: 'ir' },
  { q: 'خرید ساعت سیتیزن', brand: 'Citizen', lang: 'fa', gl: 'ir' },
  { q: 'خرید ساعت کاسیو', brand: 'Casio', lang: 'fa', gl: 'ir' },
  { q: 'خرید ساعت تودور', brand: 'Tudor', lang: 'fa', gl: 'ir' },
  { q: 'original swiss watch', brand: 'Other', lang: 'en', gl: 'us' },
];

const DEFAULT_REFS = [
  { brand: 'Omega', reference: '310.30.42.50.01.001', label: 'Speedmaster Moonwatch Professional' },
  { brand: 'Omega', reference: '210.30.42.20.03.001', label: 'Seamaster Diver 300M Blue' },
  { brand: 'Tudor', reference: 'M79030N-0001', label: 'Black Bay 58' },
  { brand: 'Longines', reference: 'L3.781.4.96.6', label: 'HydroConquest 41mm' },
];

function parseArgs(argv) {
  const args = {
    out: path.join(__dirname, 'output', 'market-intel'),
    input: null,
    refs: null,
    publish: false,
    skipGoogle: false,
    skipGlobal: false,
    apiUrl: process.env.ARIWATCH_API_URL || 'https://ariwatch.ir',
    agentKey: process.env.ARIWATCH_AGENT_KEY || '',
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--publish') { args.publish = true; continue; }
    if (flag === '--skip-google') { args.skipGoogle = true; continue; }
    if (flag === '--skip-global') { args.skipGlobal = true; continue; }
    const next = argv[++i];
    if (next === undefined) throw new Error(`Missing value for ${flag}`);
    switch (flag) {
      case '--out': args.out = path.resolve(next); break;
      case '--input': args.input = path.resolve(next); break;
      case '--refs': args.refs = next; break;
      case '--api-url': args.apiUrl = next; break;
      case '--agent-key': args.agentKey = next; break;
      default: throw new Error(`Unknown flag: ${flag}`);
    }
  }
  return args;
}

async function fetchGoogleSuggestions(entry) {
  const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=${entry.lang}&gl=${entry.gl}&q=${encodeURIComponent(entry.q)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const list = Array.isArray(data?.[1]) ? data[1] : [];
  return list.slice(0, 6).map((suggestion, idx) => ({
    sourceName: entry.lang === 'fa' ? 'Google Suggest Iran' : 'Google Suggest Global',
    sourceType: 'search_trend',
    signalKind: 'trending_keyword',
    brand: entry.brand,
    modelName: String(suggestion).slice(0, 180),
    popularityScore: Math.max(40, 90 - idx * 8),
    inStock: true,
    url: `https://www.google.com/search?q=${encodeURIComponent(suggestion)}`,
    notes: `Auto-collected suggestion for "${entry.q}"`,
  }));
}

function buildMarkdown(signals, warnings) {
  const lines = ['# AriWatch Multi-Source Market Intelligence Report', '', `Generated: ${new Date().toISOString()}`, `Total signals: ${signals.length}`, ''];
  if (warnings.length) {
    lines.push('## Warnings', ...warnings.map(w => `- ${w}`), '');
  }
  lines.push('| Source | Type | Kind | Brand | Model / Keyword | Toman | USD | Score |', '|---|---|---|---|---|---:|---:|---:|');
  for (const s of signals) {
    lines.push(`| ${s.sourceName} | ${s.sourceType} | ${s.signalKind} | ${s.brand} | ${s.modelName} | ${s.priceToman ? s.priceToman.toLocaleString('en-US') : '—'} | ${s.priceUsd ? `$${s.priceUsd}` : '—'} | ${s.popularityScore} |`);
  }
  return lines.join('\n') + '\n';
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const signals = [];
  const warnings = [];

  if (!args.skipGoogle) {
    console.log('1/3 Collecting Google Suggest trends (Iran + Global)...');
    for (const q of GOOGLE_QUERIES) {
      try {
        signals.push(...await fetchGoogleSuggestions(q));
      } catch (err) {
        warnings.push(`Google Suggest failed for "${q.q}": ${err.message}`);
      }
    }
  }

  if (!args.skipGlobal) {
    console.log('2/3 Benchmarking global dealer prices (PrestigeTime + live TGJU/Wallex FX)...');
    try {
      const fx = await fetchLiveFxRates({});
      const usdRate = fx.ratesToman.USD;
      const targets = args.refs
        ? args.refs.split(',').map(r => r.trim()).filter(Boolean).map(ref => ({ brand: 'Other', reference: ref, label: ref }))
        : DEFAULT_REFS;
      for (const item of targets) {
        try {
          const ext = await extractWatchFromPrestigeTime(item.brand, item.reference);
          const usd = ext.dealerUsd || ext.retailUsd;
          signals.push({
            sourceName: 'PrestigeTime',
            sourceType: 'global_dealer',
            signalKind: 'competitor_price',
            brand: item.brand,
            modelName: ext.rawTitle || item.label,
            referenceCode: item.reference,
            priceUsd: usd || undefined,
            priceToman: usd ? Math.round((usd * usdRate) / 100_000) * 100_000 : undefined,
            inStock: true,
            popularityScore: 80,
            url: ext.productUrl,
            notes: `MSRP $${ext.retailUsd || 'N/A'} | Dealer $${ext.dealerUsd || 'N/A'} | FX ${usdRate.toLocaleString('en-US')} Toman`,
          });
        } catch (err) {
          warnings.push(`PrestigeTime failed for ${item.reference}: ${err.message}`);
        }
      }
    } catch (err) {
      warnings.push(`FX fetch failed: ${err.message}`);
    }
  }

  if (args.input) {
    console.log(`3/3 Merging competitor snapshot from ${args.input}...`);
    const raw = JSON.parse(await fs.readFile(args.input, 'utf8'));
    const list = Array.isArray(raw) ? raw : raw.signals || [];
    for (const s of list) signals.push(s);
  }

  await fs.mkdir(args.out, { recursive: true });
  await fs.writeFile(path.join(args.out, 'signals.json'), JSON.stringify({ signals }, null, 2));
  await fs.writeFile(path.join(args.out, 'report.md'), buildMarkdown(signals, warnings));
  console.log(`Saved ${signals.length} signal(s) to ${args.out}`);

  if (args.publish) {
    if (!args.agentKey.trim()) throw new Error('ARIWATCH_AGENT_KEY or --agent-key is required for --publish');
    if (!signals.length) { console.log('No signals to publish.'); return; }
    for (let i = 0; i < signals.length; i += 200) {
      const chunk = signals.slice(i, i + 200);
      const res = await fetch(`${args.apiUrl.replace(/\/+$/, '')}/api/admin/marketing/signals/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${args.agentKey.trim()}` },
        body: JSON.stringify({ signals: chunk }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(`Publish failed (${res.status}): ${JSON.stringify(body)}`);
      console.log(`Published batch ${i / 200 + 1}: upserted ${body.upsertedCount}`);
    }
  }
}

main().catch(err => {
  console.error('MARKET_INTEL_FAILED:', err.message);
  process.exitCode = 1;
});
