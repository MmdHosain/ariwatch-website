const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes, createHash } = require('node:crypto');
const { readFile, mkdtemp, writeFile, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
const { applySchema } = require('./helpers/schema.cjs');
const { createApp } = require('../dist/presentation/app');
const { DEFAULT_STOREFRONT_CONFIG } = require('../dist/domain/entities/StoreSettings');

test('hero and storefront settings use real sessions, scoped permissions, fresh public reads and atomic partial saves', async t => {
  const pg = new PGlite();
  let server;
  t.after(async () => { if (server) await new Promise(resolve => server.close(resolve)); await pg.close(); });
  await applySchema(pg);
  const adapter = executor => async (sql, params = []) => {
    const result = await executor.query(sql, params);
    return { ...result, rowCount: result.affectedRows ?? result.rows.length };
  };
  const db = { query: adapter(pg), transaction: work => pg.transaction(tx => work({ query: adapter(tx) })) };
  const tokens = {};
  for (const [index, role] of ['admin', 'user', 'staff_orders', 'staff_catalog', 'staff_blog'].entries()) {
    const user = (await pg.query('INSERT INTO users(mobile,role) VALUES($1,$2) RETURNING id', [`0912777000${index}`, role])).rows[0];
    const token = randomBytes(32).toString('base64url');
    tokens[role] = token;
    await pg.query('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,NOW()+INTERVAL \'1 day\')',
      [createHash('sha256').update(token).digest('hex'), user.id]);
  }
  server = createApp({ db }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const api = async (path, { role, method = 'GET', body, raw } = {}) => {
    const response = await fetch(origin + path, {
      method,
      headers: {
        ...(role ? { Authorization: `Bearer ${tokens[role]}` } : {}),
        ...(body !== undefined || raw !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
    return { status: response.status, data: await response.json(), cache: response.headers.get('Cache-Control') };
  };
  const adminSave = body => api('/api/admin/settings', { role: 'admin', method: 'PUT', body });
  const publicDefault = await api('/api/storefront/settings');
  assert.equal(publicDefault.status, 200);
  assert.equal(publicDefault.cache, 'no-store');
  assert.deepEqual(publicDefault.data, { heroStyle: 'ariwatch', storefront: DEFAULT_STOREFRONT_CONFIG });
  assert.equal((await api('/api/admin/settings')).status, 401);
  assert.equal((await api('/api/admin/settings', { method: 'PUT', body: { heroStyle: 'classic-clock' } })).status, 401);
  for (const role of ['user', 'staff_orders', 'staff_catalog', 'staff_blog']) {
    assert.equal((await api('/api/admin/settings', { role })).status, 403);
    assert.equal((await api('/api/admin/settings', { role, method: 'PUT', body: { heroStyle: 'classic-clock' } })).status, 403);
  }
  assert.deepEqual((await api('/api/admin/settings', { role: 'admin' })).data, { shippingCost: 0, heroStyle: 'ariwatch', storefront: DEFAULT_STOREFRONT_CONFIG });
  assert.equal((await adminSave({ shippingCost: 75000 })).data.shippingCost, 75000);
  assert.equal((await adminSave({ heroStyle: 'classic-clock' })).data.heroStyle, 'classic-clock');
  assert.equal((await api('/api/storefront/settings')).data.heroStyle, 'classic-clock');
  assert.deepEqual((await api('/api/shipping')).data, { shippingCost: 75000 });

  const toggleSave = await adminSave({
    storefront: {
      buyingPaths: { showHighCopyCard: false, customTitleEn: 'CHOOSE YOUR PATH' },
      header: { showWhatsapp: false },
    },
  });
  assert.equal(toggleSave.status, 200);
  assert.equal(toggleSave.data.storefront.buyingPaths.showHighCopyCard, false);
  assert.equal(toggleSave.data.storefront.buyingPaths.showOriginalCard, true);
  assert.equal(toggleSave.data.storefront.buyingPaths.customTitleEn, 'CHOOSE YOUR PATH');
  assert.equal(toggleSave.data.storefront.header.showWhatsapp, false);

  const concurrent = await Promise.all([
    adminSave({ shippingCost: 180000 }),
    adminSave({ heroStyle: 'watch-photos' }),
    adminSave({ storefront: { buyingPaths: { showCustomCard: false }, footer: { showRubika: false } } }),
  ]);
  assert.ok(concurrent.every(response => response.status === 200));
  const afterConcurrent = (await api('/api/admin/settings', { role: 'admin' })).data;
  assert.equal(afterConcurrent.shippingCost, 180000);
  assert.equal(afterConcurrent.heroStyle, 'watch-photos');
  assert.equal(afterConcurrent.storefront.buyingPaths.showHighCopyCard, false);
  assert.equal(afterConcurrent.storefront.buyingPaths.showCustomCard, false);
  assert.equal(afterConcurrent.storefront.footer.showRubika, false);

  for (const body of [
    {}, [], null, 'classic-clock', { heroStyle: 'unsupported' }, { heroStyle: null }, { heroStyle: 1 },
    { shippingCost: -1 }, { shippingCost: 0.5 }, { shippingCost: '100' }, { shippingCost: 100000001 },
    { storefront: {} }, { storefront: { unknownSection: { enabled: true } } },
    { storefront: { header: { unknownToggle: true } } }, { storefront: { header: { enabled: 'yes' } } },
    { storefront: { lookbook: { style: 'invalid-style' } } },
    { storefront: { footer: { instagramUrl: 'javascript:alert(1)' } } },
  ]) {
    const response = await adminSave(body);
    assert.equal(response.status, 400, JSON.stringify(body));
  }
});

test('hero migration supplies the photo default and preserves existing shipping and selected style on restart', async t => {
  const pg = new PGlite();
  t.after(() => pg.close());
  const directory = join(__dirname, '../src/infrastructure/database');
  const schema = await readFile(join(directory, 'schema.sql'), 'utf8');
  const commerce = await readFile(join(directory, 'features/02-commerce.sql'), 'utf8');
  const migration = await readFile(join(directory, 'features/06-storefront-settings.sql'), 'utf8');
  await pg.exec(schema);
  await pg.exec(commerce);
  await pg.query('UPDATE store_settings SET shipping_cost=123000');
  await pg.exec(migration);
  assert.deepEqual((await pg.query('SELECT shipping_cost,hero_style FROM store_settings')).rows[0], { shipping_cost: '123000', hero_style: 'watch-photos' });
  await pg.query("UPDATE store_settings SET shipping_cost=654000,hero_style='classic-clock'");
  await pg.exec(commerce);
  await pg.exec(migration);
  assert.deepEqual((await pg.query('SELECT shipping_cost,hero_style FROM store_settings')).rows[0], { shipping_cost: '654000', hero_style: 'classic-clock' });
  await assert.rejects(pg.query("UPDATE store_settings SET hero_style='invalid'"), error => error.code === '23514');
});

test('storefront media endpoint lists and serves VPS-hosted videos while ignoring dotfiles', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'ariwatch-storefront-media-'));
  let server;
  t.after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  });
  await writeFile(join(dir, 'ariwatch-hero-1-4k.mp4'), Buffer.from('mp4-bytes'));
  await writeFile(join(dir, 'hero-poster.avif'), Buffer.from('avif-bytes'));
  await writeFile(join(dir, '.hidden.mp4'), Buffer.from('secret'));
  await writeFile(join(dir, 'notes.txt'), Buffer.from('ignore-me'));

  server = createApp({ storefrontMediaDirectory: dir }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;

  const listRes = await fetch(`${origin}/api/storefront/media`);
  assert.equal(listRes.status, 200);
  assert.equal(listRes.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await listRes.json(), { files: ['ariwatch-hero-1-4k.mp4', 'hero-poster.avif'] });

  const mediaRes = await fetch(`${origin}/media/storefront/ariwatch-hero-1-4k.mp4`);
  assert.equal(mediaRes.status, 200);
  assert.equal(mediaRes.headers.get('Cross-Origin-Resource-Policy'), 'cross-origin');
  assert.equal(await mediaRes.text(), 'mp4-bytes');

  const dotfileRes = await fetch(`${origin}/media/storefront/.hidden.mp4`);
  assert.notEqual(dotfileRes.status, 200);
});
