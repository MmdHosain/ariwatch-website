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

const seo = loadTs(path.resolve(__dirname, '../services/seo.ts'));

test('homeMetadata produces localized FA/EN SEO metadata with hreflang and OG/Twitter image', () => {
  process.env.NEXT_PUBLIC_SITE_URL = 'https://ariwatch.ir';
  const fa = seo.homeMetadata('fa');
  assert.match(fa.title, /آری‌واچ/);
  assert.match(fa.description, /اورجینال/);
  assert.equal(fa.alternates.canonical, 'https://ariwatch.ir/fa');
  assert.equal(fa.alternates.languages['fa-IR'], 'https://ariwatch.ir/fa');
  assert.equal(fa.alternates.languages['en-US'], 'https://ariwatch.ir/en');
  assert.equal(fa.alternates.languages['x-default'], 'https://ariwatch.ir/fa');
  assert.equal(fa.openGraph.locale, 'fa_IR');
  assert.ok(fa.openGraph.images[0].url.includes('/resourses/'));
  assert.equal(fa.twitter.card, 'summary_large_image');

  const en = seo.homeMetadata('en');
  assert.match(en.title, /AriWatch/);
  assert.equal(en.alternates.canonical, 'https://ariwatch.ir/en');
  assert.equal(en.openGraph.locale, 'en_US');
});

test('watchesCatalogMetadata sets noindex for search queries and keeps catalog indexable', () => {
  const indexable = seo.watchesCatalogMetadata('fa', { category: 'original' });
  assert.equal(indexable.robots, undefined);
  assert.equal(indexable.alternates.canonical, 'https://ariwatch.ir/fa/watches');

  const search = seo.watchesCatalogMetadata('fa', { query: 'omega' });
  assert.equal(search.robots.index, false);
  assert.equal(search.robots.follow, true);
  assert.match(search.title, /omega/);
});

test('watchMetadata preserves hreflang and uses watch image in OpenGraph and Twitter', () => {
  const meta = seo.watchMetadata(
    {
      id: 'abc-123',
      name: 'Omega Speedmaster',
      description: 'Iconic moonwatch',
      imageUrl: '/resourses/editorial-omega-2.jpg',
      price: 1000,
      stockQuantity: 1,
    },
    'fa'
  );
  assert.equal(meta.alternates.languages['en-US'], 'https://ariwatch.ir/en/watches/abc-123');
  assert.equal(meta.openGraph.locale, 'fa_IR');
  assert.equal(meta.openGraph.images[0].url, '/resourses/editorial-omega-2.jpg');
  assert.equal(meta.twitter.images[0], '/resourses/editorial-omega-2.jpg');
});

test('homeJsonLd emits Organization and WebSite with SearchAction and filters sameAs to HTTPS only', () => {
  process.env.NEXT_PUBLIC_SITE_URL = 'https://ariwatch.ir';
  const ld = seo.homeJsonLd('fa', [
    'https://instagram.com/ariwatch',
    'javascript:alert(1)',
    'http://insecure.example',
    '',
  ]);
  const org = ld['@graph'].find(x => x['@type'] === 'Organization');
  const site = ld['@graph'].find(x => x['@type'] === 'WebSite');
  assert.ok(org && site);
  assert.deepEqual(org.sameAs, ['https://instagram.com/ariwatch']);
  assert.equal(site.potentialAction['@type'], 'SearchAction');
  assert.equal(site.potentialAction.target.urlTemplate, 'https://ariwatch.ir/fa/watches?q={search_term_string}');
});

test('privatePageMetadata sets noindex while preserving link following', () => {
  const meta = seo.privatePageMetadata('fa', 'سبد خرید', 'Shopping Cart');
  assert.equal(meta.title, 'سبد خرید | آری‌واچ');
  assert.equal(meta.robots.index, false);
  assert.equal(meta.robots.follow, true);
});
