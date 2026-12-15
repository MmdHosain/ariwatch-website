const { test } = require('node:test');
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

const cache = new Map();
function resolveTs(fromFile, specifier) {
  const base = path.resolve(path.dirname(fromFile), specifier);
  if (existsSync(base + '.ts')) return base + '.ts';
  if (existsSync(path.join(base, 'index.ts'))) return path.join(base, 'index.ts');
  return base;
}

function load(filename) {
  if (cache.has(filename)) return cache.get(filename).exports;
  const instance = new Module(filename);
  instance.filename = filename;
  cache.set(filename, instance);
  instance.require = (id) => (id.startsWith('.') ? load(resolveTs(filename, id)) : require(id));
  const transpiled = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  instance._compile(transpiled, filename);
  return instance.exports;
}

const health = load(path.resolve(__dirname, '../services/catalog/productHealth.ts'));
const formModel = load(path.resolve(__dirname, '../components/admin/watchFormModel.ts'));
const NOW = Date.parse('2026-12-11T12:00:00Z');

const healthyWatch = {
  id: '283d6d43-6a18-460f-b2d1-9180fbd9ee35',
  name: 'Rolex Datejust 41 Blue',
  description: 'A refined 41mm timepiece with fluted bezel and automatic movement.',
  price: 450000000,
  imageUrl: '/resourses/hero-santos.png',
  category: 'original',
  status: 'published',
  stockQuantity: 10,
  variants: [],
  salePrice: null,
  saleStartsAt: null,
  saleEndsAt: null,
  sku: 'ARW-RLX-41',
  features: '41mm steel case, sapphire crystal, 100m water resistance',
  metaTitle: 'Rolex Datejust 41 | Ariwatch',
  metaDescription: 'Buy Rolex Datejust 41 Blue Dial original timepiece at Ariwatch.',
};

test('complete published watch scores 100% with no issues', () => {
  const report = health.evaluateWatchHealth(healthyWatch, NOW);
  assert.equal(report.score, 100);
  assert.equal(report.needsAttention, false);
  assert.equal(report.isPublishReady, true);
  assert.equal(report.errorCount, 0);
  assert.equal(report.warningCount, 0);
  assert.deepEqual(report.sectionStatus, {
    basics: 'ok',
    media: 'ok',
    pricing: 'ok',
    inventory: 'ok',
    seo: 'ok',
  });
});

test('missing image, price, description, out-of-stock, and invalid sale map to exact sections', () => {
  const broken = {
    ...healthyWatch,
    description: '',
    imageUrl: 'placeholder',
    price: null,
    stockQuantity: 0,
    salePrice: 1000000,
    saleStartsAt: '2026-12-12T10:00:00Z',
    saleEndsAt: '2026-12-11T10:00:00Z',
  };
  const report = health.evaluateWatchHealth(broken, NOW);
  assert.equal(report.needsAttention, true);
  assert.equal(report.isPublishReady, false);

  const byCode = new Map(report.issues.map((issue) => [issue.code, issue]));
  assert.equal(byCode.get('missing_description')?.section, 'basics');
  assert.equal(byCode.get('missing_image')?.section, 'media');
  assert.equal(byCode.get('missing_price')?.section, 'pricing');
  assert.equal(byCode.get('invalid_sale')?.section, 'pricing');
  assert.equal(byCode.get('out_of_stock')?.section, 'inventory');
  assert.equal(report.sectionStatus.media, 'error');
  assert.equal(report.sectionStatus.pricing, 'error');
  assert.equal(report.sectionStatus.inventory, 'error');
});

test('custom order watches with zero stock do not trigger stock alerts', () => {
  const customWatch = { ...healthyWatch, category: 'custom', stockQuantity: 0 };
  const report = health.evaluateWatchHealth(customWatch, NOW);
  const codes = report.issues.map((i) => i.code);
  assert.equal(codes.includes('out_of_stock'), false);
  assert.equal(codes.includes('low_stock'), false);
  assert.equal(report.score, 100);
});

test('summarizeCatalogHealth and watchMatchesIssueFilter cover active/expired sales, drafts, and issues', () => {
  const activeSaleWatch = {
    ...healthyWatch,
    id: 'watch-1',
    salePrice: 400000000,
    saleStartsAt: '2026-12-10T10:00:00Z',
    saleEndsAt: '2026-12-15T10:00:00Z',
  };
  const expiredSaleWatch = {
    ...healthyWatch,
    id: 'watch-2',
    salePrice: 400000000,
    saleStartsAt: '2026-12-01T10:00:00Z',
    saleEndsAt: '2026-12-10T10:00:00Z',
  };
  const draftMissingImage = {
    ...healthyWatch,
    id: 'watch-3',
    status: 'draft',
    imageUrl: '',
    price: null,
    stockQuantity: 2,
    metaTitle: '',
    metaDescription: '',
  };

  const summary = health.summarizeCatalogHealth([activeSaleWatch, expiredSaleWatch, draftMissingImage], NOW);
  assert.equal(summary.total, 3);
  assert.equal(summary.published, 2);
  assert.equal(summary.drafts, 1);
  assert.equal(summary.activeSales, 1);
  assert.equal(summary.expiredSales, 1);
  assert.equal(summary.missingImage, 1);
  assert.equal(summary.missingPrice, 1);
  assert.equal(summary.lowStock, 1);
  assert.equal(summary.missingSeo, 1);
  assert.equal(summary.healthy, 1);
  assert.equal(summary.needsAttention, 2);

  assert.equal(health.watchMatchesIssueFilter(activeSaleWatch, 'healthy', NOW), true);
  assert.equal(health.watchMatchesIssueFilter(expiredSaleWatch, 'sale_issue', NOW), true);
  assert.equal(health.watchMatchesIssueFilter(draftMissingImage, 'missing_image', NOW), true);
  assert.equal(health.watchMatchesIssueFilter(draftMissingImage, 'draft', NOW), true);
});

test('draftToPreviewWatch and evaluateDraftHealth handle empty inputs and incomplete variants safely', () => {
  const draft = {
    ...formModel.watchDraft(null),
    name: 'Cartier Santos',
    description: 'Classic square case timepiece with clean dial.',
    price: '',
    stockQuantity: '',
    saleStartsAt: '2026-12-12T10:00',
    variants: [{ id: 'v1', label: '', sku: '', color: 'Silver', price: '', stockQuantity: 2 }],
  };

  const preview = health.draftToPreviewWatch(draft);
  assert.equal(preview.price, null);
  assert.equal(preview.stockQuantity, 0);
  assert.equal(preview.variants[0].price, 0);

  const report = health.evaluateDraftHealth(draft, NOW);
  const codes = new Set(report.issues.map((i) => i.code));
  assert.equal(codes.has('incomplete_variant'), true);
  assert.equal(codes.has('invalid_sale'), true);
});

test('watchPayload throws WatchFormValidationError with target section and builds clean payload', () => {
  const baseDraft = formModel.watchDraft(healthyWatch);
  assert.throws(
    () => formModel.watchPayload({ ...baseDraft, name: '' }, 'fa'),
    (err) => err instanceof formModel.WatchFormValidationError && err.section === 'basics',
  );
  assert.throws(
    () => formModel.watchPayload({ ...baseDraft, imageUrl: 'invalid-url' }, 'en'),
    (err) => err instanceof formModel.WatchFormValidationError && err.section === 'media',
  );
  assert.throws(
    () => formModel.watchPayload({ ...baseDraft, price: '0' }, 'en'),
    (err) => err instanceof formModel.WatchFormValidationError && err.section === 'pricing',
  );
  assert.throws(
    () => formModel.watchPayload({
      ...baseDraft,
      variants: [
        { id: 'v1', label: 'A', sku: 'dup', color: '', price: 1000, stockQuantity: 1 },
        { id: 'v2', label: 'B', sku: 'DUP', color: '', price: 2000, stockQuantity: 1 },
      ],
    }, 'en'),
    (err) => err instanceof formModel.WatchFormValidationError && err.section === 'inventory',
  );

  const payload = formModel.watchPayload(baseDraft, 'en');
  assert.equal(payload.name, healthyWatch.name);
  assert.equal(payload.price, healthyWatch.price);
  assert.equal(formModel.parseWatchEditorSection('pricing'), 'pricing');
  assert.equal(formModel.parseWatchEditorSection('unknown'), 'basics');
});
