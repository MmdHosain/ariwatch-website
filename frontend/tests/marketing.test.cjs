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

const marketingExport = loadTs(path.resolve(__dirname, '../services/marketingExport.ts'));

const sample = {
  summary: {
    overpricedCount: 1,
    priceAdvantageCount: 2,
    assortmentGapCount: 1,
    conversionLeakCount: 1,
    contentGapCount: 1,
    seoIssueCount: 1,
    trackedSignalsCount: 4,
    openDemandRequests: 2,
  },
  actionPlan: [
    {
      priority: 'high',
      area: 'pricing',
      titleFa: 'بازنگری قیمت ۱ ساعت گران‌تر از رقبا',
      titleEn: 'Reprice 1 overpriced original watch',
      detailFa: 'اختلاف بیش از ۳٪',
      detailEn: 'Over 3% above competitor average',
      href: '/admin/marketing',
    },
  ],
  competitors: {
    pricePositioning: [
      {
        watchId: 'w-1',
        name: 'Omega Seamaster 300M',
        sku: 'OMEGA-210',
        ourPriceToman: 420000000,
        lowestCompetitorToman: 380000000,
        avgCompetitorToman: 380000000,
        highestCompetitorToman: 380000000,
        diffPercent: 10.5,
        position: 'overpriced',
        observationCount: 1,
        sources: ['PrestigeTime'],
      },
    ],
    assortmentGaps: [
      {
        normalizedKey: 'ref:wssa0029',
        brand: 'Cartier',
        modelName: 'Santos Medium',
        referenceCode: 'WSSA0029',
        catalogStatus: 'missing',
        matchedWatchId: null,
        sources: [{ sourceName: 'IranTimer', sourceType: 'competitor_store', signalKind: 'competitor_bestseller', priceToman: 490000000, priceUsd: null, inStock: true, url: '', observedAt: '2026-12-28T00:00:00.000Z' }],
        sourceCount: 1,
        avgCompetitorPriceToman: 490000000,
        avgCompetitorPriceUsd: null,
        opportunityScore: 110,
      },
    ],
    scorecards: [],
  },
  demandHighlights: { missingWatches: [], brandGaps: [], restockPriorities: [] },
  channels: [],
  campaigns: [],
  conversionLeaks: [],
  promoteWinners: [],
  contentOpportunities: [
    {
      normalizedKey: 'ref:wssa0029',
      brand: 'Cartier',
      model: 'Santos Medium',
      referenceCode: 'WSSA0029',
      priorityScore: 110,
      demandSource: 'competitor',
      suggestedTitleFa: 'راهنمای خرید و تشخیص اصالت Cartier Santos Medium',
      suggestedTitleEn: 'Cartier Santos Medium Buying & Authenticity Guide',
      targetKeywordFa: 'خرید ساعت اورجینال Cartier Santos Medium',
      targetKeywordEn: 'buy original Cartier Santos Medium',
    },
  ],
  seoAudit: [],
  audienceReadiness: { newsletterCount: 10, activeCouponCount: 2, openDemandRequests: 2 },
  signals: [],
  range: { from: '2026-11-28T00:00:00.000Z', to: '2026-12-28T00:00:00.000Z', days: 30 },
};

test('buildMarketingMarkdownReport outputs Persian and English executive marketing reports', () => {
  const mdFa = marketingExport.buildMarketingMarkdownReport(sample, true);
  assert.match(mdFa, /هوش بازاریابی/);
  assert.match(mdFa, /Omega Seamaster 300M/);
  assert.match(mdFa, /WSSA0029/);
  assert.match(mdFa, /راهنمای خرید و تشخیص اصالت/);

  const mdEn = marketingExport.buildMarketingMarkdownReport(sample, false);
  assert.match(mdEn, /Executive Marketing & Competitor Analysis Report/);
  assert.match(mdEn, /Reprice 1 overpriced/);
  assert.match(mdEn, /Cartier Santos Medium/);
});
