const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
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
function loadTs(filename) {
  if (cache.has(filename)) return cache.get(filename).exports;
  const instance = new Module(filename);
  instance.filename = filename;
  cache.set(filename, instance);
  instance.require = id => (id.startsWith('.') ? loadTs(resolveTs(filename, id)) : require(id));
  const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  instance._compile(code, filename);
  return instance.exports;
}

const {
  ACCESSIBLE_MAX_TOMAN,
  MID_LUXURY_MAX_TOMAN,
  sortFeaturedWatches,
} = loadTs(path.resolve(__dirname, '../services/catalog/merchandising.ts'));
const { BRAND_CATALOG, matchesBrand } = loadTs(path.resolve(__dirname, '../services/catalog/brands.ts'));

function makeWatch(id, name, sku, price, stockQuantity = 2, extra = {}) {
  return {
    id, name, sku, price, stockQuantity, category: 'original',
    description: '', imageUrl: '/watch.jpg',
    salePrice: null, saleStartsAt: null, saleEndsAt: null, variants: [], ...extra,
  };
}

test('sortFeaturedWatches balances prestige, accessible, and mid-luxury tiers across distinct brands without mutation', () => {
  const input = [
    makeWatch('1', 'Omega Speedmaster Hesalite', 'OMEGA-1', 2_280_000_000),
    makeWatch('2', 'Omega Speedmaster Sapphire', 'OMEGA-2', 2_630_000_000),
    makeWatch('3', 'Omega Seamaster Blue', 'OMEGA-3', 1_960_000_000),
    makeWatch('4', 'Omega De Ville Prestige', 'OMEGA-4', 1_610_000_000),
    makeWatch('5', 'Rolex Submariner Date', 'ROLEX-1', 5_260_000_000),
    makeWatch('6', 'Rolex Datejust 41', 'ROLEX-2', 4_970_000_000),
    makeWatch('7', 'Cartier Santos Large', 'CARTIER-1', 2_690_000_000),
    makeWatch('8', 'Longines HydroConquest', 'LONGINES-1', 585_000_000),
    makeWatch('9', 'Tudor Black Bay 58', 'TUDOR-1', 1_170_000_000),
    makeWatch('10', 'Casio G-Shock GA-2100', 'CASIO-1', 32_000_000),
    makeWatch('11', 'Orient Bambino 38mm', 'ORIENT-1', 86_000_000),
    makeWatch('12', 'Tissot PRX Powermatic 80', 'TISSOT-1', 212_000_000),
  ];
  const snapshot = input.map(w => w.id);
  const result = sortFeaturedWatches(input);

  assert.deepEqual(input.map(w => w.id), snapshot);
  assert.equal(result.length, input.length);

  assert.ok(result[0].price > MID_LUXURY_MAX_TOMAN);
  assert.ok(result[1].price > 0 && result[1].price <= ACCESSIBLE_MAX_TOMAN);
  assert.ok(result[2].price > ACCESSIBLE_MAX_TOMAN && result[2].price <= MID_LUXURY_MAX_TOMAN);

  const firstSixBrands = new Set(
    result.slice(0, 6).map(w => BRAND_CATALOG.find(b => matchesBrand(w, b))?.slug || w.sku)
  );
  assert.ok(firstSixBrands.size >= 5, `Expected >=5 distinct brands in top 6, got ${Array.from(firstSixBrands)}`);
});

test('sortFeaturedWatches ranks in-stock and on-sale ahead of out-of-stock within the same tier', () => {
  const now = Date.parse('2026-12-30T12:00:00Z');
  const items = [
    makeWatch('oos', 'Alpha Watch', 'ALP-1', 500_000_000, 0),
    makeWatch('normal', 'Beta Watch', 'BET-1', 500_000_000, 2),
    makeWatch('sale', 'Gamma Watch', 'GAM-1', 500_000_000, 2, {
      salePrice: 450_000_000,
      saleStartsAt: '2026-12-29T00:00:00Z',
      saleEndsAt: '2026-12-31T00:00:00Z',
    }),
  ];
  const sorted = sortFeaturedWatches(items, now);
  assert.deepEqual(sorted.map(w => w.id), ['sale', 'normal', 'oos']);
  assert.deepEqual(sortFeaturedWatches([]), []);
  assert.equal(sortFeaturedWatches([items[0]]).length, 1);
});

test('FilterBar hides empty highcopy tab and routes empty custom tab to concierge', () => {
  const src = readFileSync(path.resolve(__dirname, '../components/watches/FilterBar.tsx'), 'utf8');
  assert.match(src, /hasHighCopy\s*\|\|\s*currentCategory\s*===\s*"highcopy"/);
  assert.match(src, /hasCustom\s*\?\s*catalogUrl\("custom",\s*currentSort\)\s*:\s*`\/\$\{lang\}\/concierge`/);
});
