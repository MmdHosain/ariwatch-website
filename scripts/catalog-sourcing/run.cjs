#!/usr/bin/env node
'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { fetchLiveFxRates } = require('./fx.cjs');
const { extractWatchFromPrestigeTime } = require('./extractors/prestigetime.cjs');
const { buildPricedWatch } = require('./pricing.cjs');
const { writeBundleOutputs } = require('./bundle.cjs');
const { publishCatalog } = require('./publisher.cjs');
const { loadRootEnv } = require('./env.cjs');

loadRootEnv();

function parseArgs(argv) {
  const args = {
    seed: null,
    out: null,
    publish: false,
    apiUrl: process.env.ARIWATCH_API_URL || 'https://ariwatch.ir',
    agentKey: process.env.ARIWATCH_AGENT_KEY || '',
    mode: 'bulk',
    margin: 0,
    round: 100_000,
    usdRate: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--publish') { args.publish = true; continue; }
    const next = argv[++i];
    if (next === undefined) throw new Error(`Missing value for flag ${flag}`);
    switch (flag) {
      case '--seed': args.seed = next; break;
      case '--out': args.out = next; break;
      case '--api-url': args.apiUrl = next; break;
      case '--agent-key': args.agentKey = next; break;
      case '--mode': args.mode = next; break;
      case '--margin': args.margin = Number(next); break;
      case '--round': args.round = Number(next); break;
      case '--usd-rate': args.usdRate = Number(next); break;
      default: throw new Error(`Unknown flag: ${flag}`);
    }
  }
  if (!args.seed) throw new Error('Usage: node scripts/catalog-sourcing/run.cjs --seed <path> [--out <dir>] [--publish] [--api-url <url>] [--mode bulk|rest] [--margin <pct>] [--round <toman>] [--usd-rate <toman>]');
  if (!Number.isFinite(args.margin) || args.margin < -50 || args.margin > 500) throw new Error('Invalid --margin percentage');
  if (!Number.isFinite(args.round) || args.round < 1) throw new Error('Invalid --round value');
  return args;
}

async function mapWithConcurrency(list, limit, worker) {
  const results = new Array(list.length);
  let cursor = 0;
  async function runWorker() {
    while (cursor < list.length) {
      const idx = cursor++;
      results[idx] = await worker(list[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, list.length) }, runWorker));
  return results;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const seedAbs = path.resolve(args.seed);
  const seedName = path.basename(seedAbs, path.extname(seedAbs));
  const outDir = path.resolve(args.out || path.join(__dirname, 'output', seedName));
  const seed = JSON.parse(await fs.readFile(seedAbs, 'utf8'));
  const list = Array.isArray(seed) ? seed : seed.watches;
  if (!Array.isArray(list) || !list.length) throw new Error('Seed file must contain a non-empty array of watches');

  if (args.publish && !args.agentKey.trim()) {
    throw new Error('Cannot --publish without ARIWATCH_AGENT_KEY env var or --agent-key flag. Create one at https://ariwatch.ir/fa/admin/agent-keys');
  }

  console.log('1/4 Fetching live FX rates (TGJU primary + Wallex USDT benchmark)...');
  const fx = await fetchLiveFxRates({ usdOverride: args.usdRate });
  console.log(`    Primary: ${fx.primarySource} | USD: ${fx.ratesToman.USD.toLocaleString('en-US')} Toman | Wallex USDT: ${fx.benchmarks.wallexUsdtToman ? fx.benchmarks.wallexUsdtToman.toLocaleString('en-US') : 'N/A'} Toman`);
  if (fx.warnings.length) console.warn('    FX warnings:', fx.warnings.join('; '));

  console.log(`2/4 Extracting ${list.length} original watch(es) and verifying packshot images...`);
  const items = await mapWithConcurrency(list, 2, async (entry, idx) => {
    const extracted = await extractWatchFromPrestigeTime(entry.brand, entry.reference);
    const priced = buildPricedWatch(entry, extracted, fx, {
      marginPercent: args.margin,
      roundTo: args.round,
    });
    console.log(`    [${idx + 1}/${list.length}] ${priced.sku} | MSRP $${priced.retailUsd} | Dealer $${priced.dealerUsd || 'N/A'} | ${priced.priceToman.toLocaleString('en-US')} Toman | ${priced.imageFilename} (${Math.round(priced.imageBytes.length / 1024)} KB)`);
    return priced;
  });

  console.log(`3/4 Building workbook.xlsx, images.zip, and comparison report in ${outDir}...`);
  const meta = {
    generatedAt: new Date().toISOString(),
    seedPath: path.relative(process.cwd(), seedAbs).replaceAll('\\', '/'),
    apiUrl: args.apiUrl,
    marginPercent: args.margin,
    roundTo: args.round,
    fx,
  };
  const { workbookBuffer, imagesZipBuffer } = await writeBundleOutputs(outDir, meta, items);
  console.log('    Bundle ready: workbook.xlsx, images.zip, report.md, report.json, images/');

  if (args.publish) {
    console.log(`4/4 Publishing to ${args.apiUrl} (mode=${args.mode})...`);
    const published = await publishCatalog({
      apiUrl: args.apiUrl,
      agentKey: args.agentKey,
      mode: args.mode,
      status: 'published',
      workbookBuffer,
      imagesZipBuffer,
      items,
    });
    console.log('    Publish result:', JSON.stringify(published.importResult));
    console.log(`    Total catalog watches: ${published.watchesCount} | Competitive prices recorded: ${published.pricesRecorded}`);
    if (published.skippedPrices.length) {
      console.warn('    Skipped price observations:', JSON.stringify(published.skippedPrices));
    }
  } else {
    console.log('4/4 Skipping live publish (run with --publish and ARIWATCH_AGENT_KEY to push to AriWatch).');
  }
}

main().catch(err => {
  console.error('SOURCING_FAILED:', err.message);
  process.exitCode = 1;
});
