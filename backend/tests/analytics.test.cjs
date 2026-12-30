const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes, createHash } = require('node:crypto');
const { createTestDb } = require('./helpers/pgliteAdapter.cjs');
const { createApp } = require('../dist/presentation/app');
const { TelegramBot } = require('../dist/application/integrations/TelegramBot');

async function seedSessions(pg) {
  const tokens = {};
  for (const [i, role] of ['admin', 'user', 'staff_orders', 'staff_catalog'].entries()) {
    const user = (await pg.query('INSERT INTO users(mobile, role) VALUES($1, $2) RETURNING id', [`0912888000${i}`, role])).rows[0];
    const token = randomBytes(32).toString('base64url');
    tokens[role] = token;
    await pg.query(
      "INSERT INTO sessions(token_hash, user_id, expires_at) VALUES($1, $2, NOW() + INTERVAL '1 day')",
      [createHash('sha256').update(token).digest('hex'), user.id]
    );
  }
  return tokens;
}

test('analytics collect, privacy hashing, bot/admin filtering, dashboard summary, and permissions', async t => {
  const { pg, db, close } = await createTestDb();
  let server;
  t.after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    await close();
  });

  const tokens = await seedSessions(pg);
  const watch = (await pg.query(
    "INSERT INTO watches(name, description, price, image_url, category, status, stock_quantity) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id",
    ['Tissot PRX Powermatic', 'Swiss automatic watch', 45000000, '/resourses/prx.jpg', 'original', 'published', 3]
  )).rows[0];

  server = createApp({ db }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const req = async (path, { role, method = 'GET', body, headers = {} } = {}) => {
    const res = await fetch(origin + path, {
      method,
      headers: {
        ...(role ? { Authorization: `Bearer ${tokens[role]}` } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, data: await res.json(), cache: res.headers.get('Cache-Control') };
  };

  const mobileUa = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';
  const desktopUa = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36';

  const r1 = await req('/api/analytics/collect', {
    method: 'POST',
    headers: { 'user-agent': mobileUa, 'cf-ipcountry': 'IR' },
    body: { eventType: 'page_view', path: '/fa', lang: 'fa', referrer: 'https://www.instagram.com/ariwatch/', visitorId: 'visitor-alpha-1', sessionId: 'sess-alpha-1' },
  });
  assert.equal(r1.status, 202);
  assert.equal(r1.data.recorded, true);

  const r2 = await req('/api/analytics/collect', {
    method: 'POST',
    headers: { 'user-agent': mobileUa, 'cf-ipcountry': 'IR' },
    body: { eventType: 'watch_view', path: `/fa/watches/${watch.id}`, watchId: watch.id, lang: 'fa', utmSource: 'torob', visitorId: 'visitor-alpha-1', sessionId: 'sess-alpha-1' },
  });
  assert.equal(r2.status, 202);
  assert.equal(r2.data.recorded, true);

  const r3 = await req('/api/analytics/collect', {
    method: 'POST',
    headers: { 'user-agent': desktopUa, 'cf-ipcountry': 'DE' },
    body: { eventType: 'add_to_cart', path: `/fa/watches/${watch.id}`, watchId: watch.id, lang: 'fa', visitorId: 'visitor-beta-2', sessionId: 'sess-beta-2' },
  });
  assert.equal(r3.status, 202);
  assert.equal(r3.data.recorded, true);

  for (const eventType of ['whatsapp_click', 'telegram_click']) {
    const r = await req('/api/analytics/collect', {
      method: 'POST',
      headers: { 'user-agent': mobileUa, 'cf-ipcountry': 'IR' },
      body: { eventType, path: `/fa/watches/${watch.id}`, watchId: watch.id, lang: 'fa', visitorId: 'visitor-alpha-1', sessionId: 'sess-alpha-1' },
    });
    assert.equal(r.status, 202);
    assert.equal(r.data.recorded, true);
  }

  const ignoredAdmin = await req('/api/analytics/collect', {
    method: 'POST',
    headers: { 'user-agent': desktopUa },
    body: { eventType: 'page_view', path: '/fa/admin/orders' },
  });
  assert.equal(ignoredAdmin.data.recorded, false);

  const ignoredBot = await req('/api/analytics/collect', {
    method: 'POST',
    headers: { 'user-agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)' },
    body: { eventType: 'page_view', path: '/fa' },
  });
  assert.equal(ignoredBot.data.recorded, false);

  const stored = (await pg.query('SELECT visitor_hash, event_type, device_type, browser, country, referrer_host, utm_source FROM analytics_events')).rows;
  assert.equal(stored.length, 5);
  assert.ok(stored.every(row => /^[0-9a-f]{64}$/.test(row.visitor_hash)));

  assert.equal((await req('/api/admin/analytics')).status, 401);
  assert.equal((await req('/api/admin/analytics', { role: 'user' })).status, 403);
  assert.equal((await req('/api/admin/analytics', { role: 'staff_catalog' })).status, 403);

  const summary = await req('/api/admin/analytics?days=7', { role: 'staff_orders' });
  assert.equal(summary.status, 200);
  assert.equal(summary.cache, 'no-store');
  assert.equal(summary.data.realtime.activeVisitors, 2);
  assert.equal(summary.data.totals.pageViews, 2);
  assert.equal(summary.data.totals.uniqueVisitors, 2);
  assert.equal(summary.data.totals.watchViews, 1);
  assert.equal(summary.data.totals.addToCart, 1);
  assert.equal(summary.data.totals.consultationClicks, 2);
  assert.equal(summary.data.topWatches[0].name, 'Tissot PRX Powermatic');
  assert.equal(summary.data.topWatches[0].views, 1);
  assert.equal(summary.data.topWatches[0].addToCart, 1);
  assert.equal(summary.data.topWatches[0].consultations, 2);
  assert.equal(summary.data.devices.mobile, 2);
  assert.equal(summary.data.recentVisits.length, 5);
  assert.ok(summary.data.recentVisits.some(v => v.eventType === 'whatsapp_click'));
  assert.ok(summary.data.recentVisits.some(v => v.eventType === 'telegram_click'));

  const adminRes = await req('/api/admin/analytics?days=1', { role: 'admin' });
  assert.equal(adminRes.status, 200);
  assert.equal(adminRes.data.daily.length >= 1, true);

  // Respect internalEnabled = false toggle
  const disable = await req('/api/admin/settings', {
    role: 'admin',
    method: 'PUT',
    body: { storefront: { analytics: { internalEnabled: false } } },
  });
  assert.equal(disable.status, 200);
  const skipped = await req('/api/analytics/collect', {
    method: 'POST',
    headers: { 'user-agent': desktopUa },
    body: { eventType: 'page_view', path: '/fa' },
  });
  assert.equal(skipped.data.recorded, false);

  // Validate provider IDs strictly
  const validProviders = await req('/api/admin/settings', {
    role: 'admin',
    method: 'PUT',
    body: {
      storefront: {
        analytics: {
          gaMeasurementId: 'g-ab12cd34ef',
          clarityProjectId: 'k8m2x9p1q4',
          umamiWebsiteId: '11111111-2222-3333-4444-555555555555',
          umamiScriptUrl: 'https://analytics.ariwatch.ir/script.js',
          umamiDashboardUrl: 'https://analytics.ariwatch.ir',
        },
      },
    },
  });
  assert.equal(validProviders.status, 200);
  assert.equal(validProviders.data.storefront.analytics.gaMeasurementId, 'G-AB12CD34EF');

  for (const bad of [
    { gaMeasurementId: 'BAD<script>' },
    { clarityProjectId: 'a" onclick="alert(1)' },
    { umamiWebsiteId: 'not-a-uuid' },
    { umamiScriptUrl: 'javascript:alert(1)' },
  ]) {
    const res = await req('/api/admin/settings', { role: 'admin', method: 'PUT', body: { storefront: { analytics: bad } } });
    assert.equal(res.status, 400, JSON.stringify(bad));
  }

  // Telegram /stats command
  const bot = new TelegramBot(db, {}, {}, { TELEGRAM_ADMIN_CHAT_IDS: '12345' });
  await bot.handle({
    update_id: 9001,
    message: { chat: { id: 12345, type: 'private' }, from: { id: 12345 }, text: '/stats' },
  });
  const outbox = (await pg.query("SELECT kind, payload FROM notification_outbox WHERE dedupe_key = 'telegram-reply:9001'")).rows[0];
  assert.equal(outbox.kind, 'telegram_reply');
  assert.match(outbox.payload.text, /Page views: 2/);
  assert.match(outbox.payload.text, /Unique visitors: 2/);
});
