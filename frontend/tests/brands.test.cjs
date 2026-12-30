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

const { BRAND_CATALOG, getBrandBySlug, matchesBrand, filterWatchesByBrand, getBrandsWithCounts } = loadTs(
  path.resolve(__dirname, '../services/catalog/brands.ts')
);
const { buildMegaPanelData } = loadTs(
  path.resolve(__dirname, '../components/layout/header/megaMenuData.ts')
);

test('BRAND_CATALOG defines 15 unique brands with FA and EN SEO metadata', () => {
  assert.equal(BRAND_CATALOG.length, 15);
  const slugs = new Set(BRAND_CATALOG.map(b => b.slug));
  assert.equal(slugs.size, 15);
  for (const b of BRAND_CATALOG) {
    assert.ok(b.seoTitleFa && b.seoTitleEn && b.seoDescriptionFa && b.seoDescriptionEn && b.introFa && b.introEn);
  }
  assert.equal(getBrandBySlug('OMEGA')?.slug, 'omega');
  assert.equal(getBrandBySlug('unknown-brand'), null);
});

test('matchesBrand handles SKU prefixes, Persian variants, ZWNJ, and avoids short-code false hits', () => {
  const watches = [
    { name: 'آی‌دبلیو‌سی اینجنیر اتوماتیک ۴۰ میلی‌متری', sku: 'IWC-IW328901' },
    { name: 'سانتوس دو کارتیه لارج', sku: 'CARTIER-WSSA0018' },
    { name: 'تگ هویر کاررا دیت ۳۹', sku: 'TAGHEUER-WBN2110.BA0639' },
    { name: 'سیکو پراسپکس آلپینیست', sku: 'SEIKO-SPB155' },
    { name: 'کاسیو جی‌شاک کاسی‌اوک', sku: 'CASIO-GA-2100-1A1' },
    { name: 'امگا سی‌مستر دایور', sku: 'OMEGA-210.30.42.20.03.001' },
  ];
  assert.equal(filterWatchesByBrand(watches, getBrandBySlug('iwc')).length, 1);
  assert.equal(filterWatchesByBrand(watches, getBrandBySlug('cartier')).length, 1);
  assert.equal(filterWatchesByBrand(watches, getBrandBySlug('tag-heuer')).length, 1);
  assert.equal(filterWatchesByBrand(watches, getBrandBySlug('seiko')).length, 1);
  assert.equal(filterWatchesByBrand(watches, getBrandBySlug('casio')).length, 1);
  assert.equal(filterWatchesByBrand(watches, getBrandBySlug('omega')).length, 1);
  assert.equal(matchesBrand({ name: 'Classic Tiwce Edition', sku: '' }, getBrandBySlug('iwc')), false);
  assert.equal(matchesBrand({ name: 'سانتوس دو کارتیر مدیوم', sku: '' }, getBrandBySlug('cartier')), true);
  assert.equal(matchesBrand({ name: 'آی‌دبلیو‌سی پورتوفینو', sku: '' }, getBrandBySlug('iwc')), true);
  assert.equal(getBrandsWithCounts(watches).reduce((s, b) => s + b.count, 0), 6);
});

test('MegaMenu watches and original panels contain zero dead-end links and link to /brands/', () => {
  const deadEnds = ['q=daytona', 'q=nautilus', 'q=royal', 'q=lange', 'q=patek', 'q=audemars', 'q=men', 'q=women'];
  for (const lang of ['fa', 'en']) {
    const panels = buildMegaPanelData(lang, {});
    for (const key of ['watches', 'original']) {
      const panel = panels[key];
      const hrefs = [
        panel.allPrimaryHref,
        ...(panel.secondaryLinks || []).map(l => l.href),
        ...panel.collections.flatMap(c => [c.href, ...c.cards.map(card => card.href)]),
      ];
      for (const href of hrefs) {
        for (const bad of deadEnds) {
          assert.ok(!href.includes(bad), `Unexpected dead-end ${bad} in ${lang}.${key}: ${href}`);
        }
      }
      assert.ok(hrefs.some(h => h.includes(`/${lang}/brands/`)), `Expected /brands/ links in ${lang}.${key}`);
    }
  }
});

test('Footer and homepage components avoid dead-end queries and route brands to /brands', () => {
  const footer = readFileSync(path.resolve(__dirname, '../components/layout/footer/FooterLinks.tsx'), 'utf8');
  assert.doesNotMatch(footer, /watches\?q=men|watches\?q=women|watches\?q=classic|watches\?q=sport/);
  assert.match(footer, /\/brands\/omega/);
  assert.match(footer, /\/brands\/rolex/);
  const editorial = readFileSync(path.resolve(__dirname, '../components/home/editorial/EditorialText.tsx'), 'utf8');
  assert.match(editorial, /\/brands\/\$\{key\}/);
  assert.match(editorial, /\/concierge\?model=/);
  for (const file of ['BrandStoryTeaser.tsx', 'ShopByBrandBanner.tsx']) {
    const src = readFileSync(path.resolve(__dirname, '../components/home', file), 'utf8');
    assert.match(src, /href=\{`\/\$\{lang\}\/brands`\}/);
  }
  for (const file of ['CategorisedLookbook.tsx', 'LookbookRightCol.tsx']) {
    const src = readFileSync(path.resolve(__dirname, '../components/home', file), 'utf8');
    assert.match(src, /getBrandBySlug\(current\.query\)/);
  }
});
