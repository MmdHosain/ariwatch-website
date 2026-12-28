const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

function loadTs(filename) {
  const instance = new Module(filename);
  instance.filename = filename;
  const transpiled = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  instance._compile(transpiled, filename);
  return instance.exports;
}

const demandExport = loadTs(path.resolve(__dirname, '../services/demandExport.ts'));

const sampleReport = {
  summary: {
    unmetSearchCount: 5,
    totalSearchCount: 10,
    zeroResultRate: 50,
    openRequestCount: 2,
    originalCatalogCount: 1,
    originalDraftCount: 1,
    outOfStockOriginalCount: 1,
    marketGapCount: 1,
  },
  missingWatches: [
    {
      normalizedKey: 'ref:31030425001001',
      brand: 'Omega',
      modelLabel: 'Speedmaster Moonwatch',
      referenceCode: '310.30.42.50.01.001',
      zeroResultSearches: 3,
      uniqueSearchers: 2,
      directRequests: 1,
      conciergeRequests: 1,
      avgBudgetToman: 550000000,
      demandScore: 16,
      status: 'new',
      linkedWatchId: null,
      requestIds: ['req-1'],
      recommendedAction: 'create_draft',
      lastSeenAt: '2026-12-28T00:00:00.000Z',
    },
  ],
  marketOpportunities: [
    {
      brand: 'Tissot',
      modelNameEn: 'PRX Powermatic 80',
      modelNameFa: 'تیسوت PRX پاورماتیک ۸۰',
      reference: 'T137.407.11.041.00',
      tier: 'entry_swiss',
      approxUsdMsrp: 725,
      officialUrl: 'https://www.tissotwatches.com',
      demandReasonFa: 'پرجست‌وجوترین ساعت سوئیسی میان‌رده',
      demandReasonEn: 'Top Swiss integrated-bracelet automatic',
      keywords: ['prx'],
      baseDemandScore: 95,
      normalizedKey: 'ref:t1374071104100',
      catalogStatus: 'missing',
      matchedWatchId: null,
      matchingSearches: 2,
      matchingRequests: 1,
      priorityScore: 113,
    },
    {
      brand: 'Rolex',
      modelNameEn: 'Submariner Date',
      modelNameFa: 'رولکس سابمارینر دیت',
      reference: '126610LN',
      tier: 'luxury_swiss',
      approxUsdMsrp: 10250,
      officialUrl: 'https://www.rolex.com',
      demandReasonFa: 'پرجست‌وجوترین مدل لوکس',
      demandReasonEn: 'Top luxury diver',
      keywords: ['submariner'],
      baseDemandScore: 98,
      normalizedKey: 'ref:126610ln',
      catalogStatus: 'published',
      matchedWatchId: 'watch-1',
      matchingSearches: 0,
      matchingRequests: 0,
      priorityScore: 98,
    },
  ],
  restockPriorities: [
    {
      watchId: 'watch-1',
      name: 'Rolex Submariner Date',
      sku: 'ROLEX-126610LN',
      effectiveStock: 0,
      pendingStockAlerts: 3,
      wishlistCount: 4,
      views: 50,
      addToCart: 2,
      restockScore: 88,
    },
  ],
  brandGaps: [
    {
      brand: 'Tissot',
      searches: 4,
      zeroResultSearches: 3,
      directRequests: 1,
      conciergeRequests: 0,
      originalPublishedCount: 0,
      originalDraftCount: 0,
      gapScore: 15,
    },
  ],
  requests: [],
  range: { from: '2026-11-28T00:00:00.000Z', to: '2026-12-28T00:00:00.000Z', days: 30 },
};

test('buildDemandMarkdownReport generates Persian and English markdown sections', () => {
  const mdFa = demandExport.buildDemandMarkdownReport(sampleReport, true);
  assert.match(mdFa, /گزارش تقاضا/);
  assert.match(mdFa, /310\.30\.42\.50\.01\.001/);
  assert.match(mdFa, /T137\.407\.11\.041\.00/);
  assert.match(mdFa, /Rolex Submariner Date/);

  const mdEn = demandExport.buildDemandMarkdownReport(sampleReport, false);
  assert.match(mdEn, /AriWatch Original Watch Demand/);
  assert.match(mdEn, /Tissot PRX Powermatic 80/);
});

test('buildSourcingSeedJson exports only missing original opportunities compatible with Spec 005', () => {
  const seed = JSON.parse(demandExport.buildSourcingSeedJson(sampleReport));
  assert.equal(seed.watches.length, 1);
  assert.equal(seed.watches[0].brand, 'Tissot');
  assert.equal(seed.watches[0].reference, 'T137.407.11.041.00');
  assert.equal(seed.watches[0].sku, 'TISSOT-T137.407.11.041.00');
  assert.equal(seed.watches[0].category, 'original');
  assert.ok(seed.watches[0].officialUrl.startsWith('https://'));
});
