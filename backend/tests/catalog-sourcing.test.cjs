const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash, randomBytes } = require('node:crypto');
const { createTestDb } = require('./helpers/pgliteAdapter.cjs');
const { createApp } = require('../dist/presentation/app');
const { roundToman, buildPricedWatch } = require('../../scripts/catalog-sourcing/pricing.cjs');
const { buildWorkbookBuffer, buildImagesZipBuffer } = require('../../scripts/catalog-sourcing/bundle.cjs');
const { publishCatalog } = require('../../scripts/catalog-sourcing/publisher.cjs');

const MINIMAL_JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46,
  0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
  0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
]);

test('pricing converts USD MSRP to Toman, applies margin and rounding, and builds comparisons', () => {
  assert.equal(roundToman(2_235_600_000, 100_000), 2_235_600_000);
  assert.equal(roundToman(2_235_650_000, 100_000), 2_235_700_000);
  assert.equal(roundToman(2_346_100_000, 'auto'), 2_350_000_000);
  assert.equal(roundToman(584_000_000, 'auto'), 585_000_000);
  assert.equal(roundToman(246_800_000, 'auto'), 247_000_000);
  assert.equal(roundToman(32_200_000, 'auto'), 32_000_000);
  const fx = {
    primarySource: 'tgju',
    fetchedAt: '2026-12-27 12:00:00',
    ratesToman: { USD: 286_650, EUR: 307_170, CHF: 332_540 },
    benchmarks: { tgjuUsdToman: 286_650, wallexUsdtToman: 291_247 },
  };
  const seed = {
    brand: 'Omega',
    reference: '310.30.42.50.01.001',
    name: 'Speedmaster Moonwatch',
    category: 'original',
    stockQuantity: 2,
    officialUrl: 'https://www.omegawatches.com/moonwatch',
  };
  const extracted = {
    source: 'PrestigeTime',
    productUrl: 'https://www.prestigetime.com/moonwatch.html',
    retailUsd: 7800,
    dealerUsd: 6708,
    currency: 'USD',
    imageUrl: 'https://www.prestigetime.com/images/moonwatch.jpg',
    imageBytes: MINIMAL_JPEG,
    imageExt: 'jpg',
    rawTitle: 'Omega Speedmaster',
    rawDescription: 'Manual chronograph',
    material: 'Stainless Steel',
    color: 'Black',
  };
  const priced = buildPricedWatch(seed, extracted, fx, { marginPercent: 10, roundTo: 100_000 });
  assert.equal(priced.sku, 'OMEGA-310.30.42.50.01.001');
  assert.equal(priced.imageFilename, 'omega-310.30.42.50.01.001.jpg');
  assert.equal(priced.priceToman, 2_459_500_000);
  assert.equal(priced.dealerToman, Math.round(6708 * 286_650));
  assert.equal(priced.usdtBenchmarkToman, Math.round(7800 * 291_247));
  assert.equal(priced.comparisons.length, 2);
  assert.equal(priced.description.includes('مبنای قیمت‌گذاری'), false);
  assert.equal(priced.description.includes('MSRP'), false);
  assert.equal(priced.description.includes('نرخ دلار'), false);
  assert.ok(priced.dealerDiffToman > 0);
  assert.ok(priced.dealerDiffPercent > 0);
});

test('sourcing bundle publishes via bulk import and updates idempotently on re-price', async t => {
  const { pg, db, close } = await createTestDb();
  const admin = (await pg.query("INSERT INTO users(mobile,role) VALUES('09120009001','admin') RETURNING id")).rows[0];
  const sessionToken = randomBytes(32).toString('base64url');
  await pg.query(
    "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,NOW()+INTERVAL '1 day')",
    [createHash('sha256').update(sessionToken).digest('hex'), admin.id]
  );
  const server = createApp({ db }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await close(); });
  const base = `http://127.0.0.1:${server.address().port}`;

  const keyRes = await fetch(`${base}/api/admin/agent-keys`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${sessionToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Catalog Sourcing Test Key' }),
  });
  assert.equal(keyRes.status, 201);
  const { token: agentKey } = await keyRes.json();

  const makeItems = usdRate => {
    const fx = {
      primarySource: 'tgju',
      fetchedAt: '2026-12-27 12:00:00',
      ratesToman: { USD: usdRate },
      benchmarks: { tgjuUsdToman: usdRate, wallexUsdtToman: usdRate + 4000 },
    };
    return [
      buildPricedWatch(
        { brand: 'Omega', reference: '310.30.42.50.01.001', name: 'Moonwatch Hesalite', category: 'original', stockQuantity: 2, officialUrl: 'https://www.omegawatches.com/a' },
        { source: 'PrestigeTime', productUrl: 'https://www.prestigetime.com/a.html', retailUsd: 7800, dealerUsd: 6708, currency: 'USD', imageUrl: 'https://www.prestigetime.com/a.jpg', imageBytes: MINIMAL_JPEG, imageExt: 'jpg' },
        fx,
        { marginPercent: 0, roundTo: 100_000 }
      ),
      buildPricedWatch(
        { brand: 'Omega', reference: '210.30.42.20.03.001', name: 'Seamaster Blue', category: 'original', stockQuantity: 3, officialUrl: 'https://www.omegawatches.com/b' },
        { source: 'PrestigeTime', productUrl: 'https://www.prestigetime.com/b.html', retailUsd: 6700, dealerUsd: 5695, currency: 'USD', imageUrl: 'https://www.prestigetime.com/b.jpg', imageBytes: MINIMAL_JPEG, imageExt: 'jpg' },
        fx,
        { marginPercent: 0, roundTo: 100_000 }
      ),
    ];
  };

  const firstItems = makeItems(286_650);
  const firstPub = await publishCatalog({
    apiUrl: base,
    agentKey,
    mode: 'bulk',
    workbookBuffer: await buildWorkbookBuffer(firstItems),
    imagesZipBuffer: buildImagesZipBuffer(firstItems),
    items: firstItems,
  });
  assert.equal(firstPub.importResult.created, 2);
  assert.equal(firstPub.importResult.updated, 0);
  assert.equal(firstPub.watchesCount, 2);
  assert.equal(firstPub.pricesRecorded, 4);

  const publicWatches = await (await fetch(`${base}/api/watches`)).json();
  assert.equal(publicWatches.length, 2);
  assert.ok(publicWatches.every(w => w.category === 'original' && w.status === 'published' && w.imageUrl.includes('/media/catalog/')));

  const prices = await (await fetch(`${base}/api/admin/prices`, { headers: { Authorization: `Bearer ${agentKey}` } })).json();
  assert.equal(prices.length, 4);

  const secondItems = makeItems(290_000);
  const secondPub = await publishCatalog({
    apiUrl: base,
    agentKey,
    mode: 'bulk',
    workbookBuffer: await buildWorkbookBuffer(secondItems),
    imagesZipBuffer: buildImagesZipBuffer(secondItems),
    items: secondItems,
  });
  assert.equal(secondPub.importResult.created, 0);
  assert.equal(secondPub.importResult.updated, 2);
  assert.equal(secondPub.watchesCount, 2);

  const updatedWatches = await (await fetch(`${base}/api/watches`)).json();
  const moonwatch = updatedWatches.find(w => w.sku === 'OMEGA-310.30.42.50.01.001');
  assert.equal(moonwatch.price, 2_262_000_000);
});
