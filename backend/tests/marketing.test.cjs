const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes, createHash } = require('node:crypto');
const { createTestDb } = require('./helpers/pgliteAdapter.cjs');
const { createApp } = require('../dist/presentation/app');
const { TelegramBot } = require('../dist/application/integrations/TelegramBot');

async function seedSessions(pg) {
  const tokens = {};
  for (const [i, role] of ['admin', 'user', 'staff_orders', 'staff_catalog'].entries()) {
    const user = (await pg.query('INSERT INTO users(mobile, role) VALUES($1, $2) RETURNING id', [`0912666000${i}`, role])).rows[0];
    const token = randomBytes(32).toString('base64url');
    tokens[role] = token;
    await pg.query("INSERT INTO sessions(token_hash, user_id, expires_at) VALUES($1, $2, NOW() + INTERVAL '1 day')",
      [createHash('sha256').update(token).digest('hex'), user.id]);
  }
  return tokens;
}

test('marketing competitor signals, pricing, assortment gaps, channels, leaks, SEO audit, and telegram /marketing', async t => {
  const { pg, db, close } = await createTestDb();
  let server;
  t.after(async () => { if (server) await new Promise(r => server.close(r)); await close(); });
  const tokens = await seedSessions(pg);

  const omega = (await pg.query(
    "INSERT INTO watches(name, description, price, image_url, category, status, stock_quantity, sku, meta_title, meta_description) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id",
    ['Omega Seamaster Diver 300M', 'Short copy', 420000000, '/resourses/seamaster.jpg', 'original', 'published', 2, 'OMEGA-210.30.42.20.03.001', '', '']
  )).rows[0];
  const tissot = (await pg.query(
    "INSERT INTO watches(name, description, price, image_url, category, status, stock_quantity, sku, meta_title, meta_description) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id",
    ['Tissot PRX Powermatic 80', 'A detailed description of the iconic integrated-bracelet Swiss automatic timepiece with Powermatic 80 movement.', 58000000, '/resourses/prx.jpg', 'original', 'published', 4, 'TISSOT-T137.407.11.041.00', 'Tissot PRX', 'Original Tissot PRX']
  )).rows[0];

  await pg.query("INSERT INTO competitive_prices(watch_id, source, url, price_toman, observed_at) VALUES($1,'PrestigeTime','https://www.prestigetime.com/a',380000000,NOW())", [omega.id]);
  await pg.query("INSERT INTO competitive_prices(watch_id, source, url, price_toman, observed_at) VALUES($1,'IranTimer','https://irantimer.example/prx',64000000,NOW())", [tissot.id]);
  await pg.query("INSERT INTO blog_articles(lang, title, slug, excerpt, blocks, status, published_at) VALUES('fa','راهنمای خرید تودور بلک بی 58','tudor-bb58-guide','بررسی رفرنس M79030N-0001','[]'::jsonb,'published',NOW())");
  await pg.query("INSERT INTO newsletter_subscriptions(email, lang) VALUES('vip@example.com','fa')");

  for (let i = 0; i < 4; i++) {
    await pg.query(
      "INSERT INTO analytics_events(event_type, visitor_hash, session_id, path, lang, watch_id, referrer_host, utm_source, utm_campaign) VALUES('watch_view',$1,$2,$3,'fa',$4,'instagram.com','instagram','spring-orig')",
      ['b'.repeat(63) + i, `sess-o-${i}`, `/fa/watches/${omega.id}`, omega.id]
    );
  }
  await pg.query(
    "INSERT INTO analytics_events(event_type, visitor_hash, session_id, path, lang, watch_id, referrer_host, utm_source, utm_campaign) VALUES('add_to_cart',$1,'sess-t','/fa/watches/t','fa',$2,'instagram.com','instagram','spring-orig')",
    ['c'.repeat(64), tissot.id]
  );

  server = createApp({ db }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const req = async (path, { role, method = 'GET', body } = {}) => {
    const res = await fetch(origin + path, {
      method,
      headers: { ...(role ? { Authorization: `Bearer ${tokens[role]}` } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    return { status: res.status, data: text ? JSON.parse(text) : null, cache: res.headers.get('Cache-Control') };
  };

  // RBAC
  assert.equal((await req('/api/admin/marketing/report')).status, 401);
  assert.equal((await req('/api/admin/marketing/report', { role: 'user' })).status, 403);
  assert.equal((await req('/api/admin/marketing/report', { role: 'staff_orders' })).status, 403);
  assert.equal((await req('/api/admin/marketing/signals', { role: 'staff_orders' })).status, 403);

  // Validation rejects http URL and invalid popularityScore
  assert.equal((await req('/api/admin/marketing/signals', {
    role: 'staff_catalog', method: 'POST',
    body: { sourceName: 'IranTimer', brand: 'Cartier', modelName: 'Santos Medium', url: 'http://insecure.example/x' },
  })).status, 400);
  assert.equal((await req('/api/admin/marketing/signals', {
    role: 'staff_catalog', method: 'POST',
    body: { sourceName: 'IranTimer', brand: 'Cartier', modelName: 'Santos Medium', popularityScore: 150 },
  })).status, 400);

  // Single upsert + idempotency
  const sig1 = await req('/api/admin/marketing/signals', {
    role: 'staff_catalog', method: 'POST',
    body: { sourceName: 'IranTimer', sourceType: 'competitor_store', signalKind: 'competitor_bestseller', brand: 'Cartier', modelName: 'Santos Medium WSSA0029', priceToman: 490000000, popularityScore: 88, url: 'https://irantimer.example/santos' },
  });
  assert.equal(sig1.status, 201);
  assert.equal(sig1.data.referenceCode, 'WSSA0029');
  const sig1Upd = await req('/api/admin/marketing/signals', {
    role: 'staff_catalog', method: 'POST',
    body: { sourceName: 'IranTimer', sourceType: 'competitor_store', signalKind: 'competitor_bestseller', brand: 'Cartier', modelName: 'Santos Medium WSSA0029', priceToman: 500000000, popularityScore: 92, url: 'https://irantimer.example/santos' },
  });
  assert.equal(sig1Upd.status, 201);
  assert.equal(sig1Upd.data.id, sig1.data.id);
  assert.equal(sig1Upd.data.priceToman, 500000000);

  // Bulk upsert: includes covered blog topic (Tudor BB58), missing Cartier, and published Tissot PRX
  const bulk = await req('/api/admin/marketing/signals/bulk', {
    role: 'admin', method: 'POST',
    body: {
      signals: [
        { sourceName: 'Torob', sourceType: 'marketplace', signalKind: 'competitor_bestseller', brand: 'Cartier', modelName: 'Santos WSSA0029', priceToman: 480000000, popularityScore: 85 },
        { sourceName: 'Torob', sourceType: 'marketplace', signalKind: 'competitor_bestseller', brand: 'Tudor', modelName: 'Black Bay 58 M79030N-0001', priceToman: 260000000, popularityScore: 80 },
        { sourceName: 'Torob', sourceType: 'marketplace', signalKind: 'competitor_price', brand: 'Tissot', modelName: 'PRX Powermatic 80 T137.407.11.041.00', priceToman: 62000000 },
        { sourceName: 'Google Suggest Iran', sourceType: 'search_trend', signalKind: 'trending_keyword', brand: 'Omega', modelName: 'خرید ساعت امگا اسپیدمستر', popularityScore: 70 },
      ],
    },
  });
  assert.equal(bulk.status, 201);
  assert.equal(bulk.data.upsertedCount, 4);

  const report = await req('/api/admin/marketing/report?days=30', { role: 'staff_catalog' });
  assert.equal(report.status, 200);
  assert.equal(report.cache, 'no-store');
  assert.equal(report.data.summary.overpricedCount, 1);
  assert.equal(report.data.summary.priceAdvantageCount, 1);

  const omegaPos = report.data.competitors.pricePositioning.find(p => p.watchId === omega.id);
  assert.equal(omegaPos.position, 'overpriced');
  const tissotPos = report.data.competitors.pricePositioning.find(p => p.watchId === tissot.id);
  assert.equal(tissotPos.position, 'advantage');

  // Assortment gaps exclude published Tissot PRX, include Cartier Santos clustered across 2 sources
  assert.equal(report.data.competitors.assortmentGaps.some(g => g.referenceCode === 'T137.407.11.041.00'), false);
  const santosGap = report.data.competitors.assortmentGaps.find(g => g.referenceCode === 'WSSA0029');
  assert.ok(santosGap && santosGap.sourceCount === 2);

  // Scorecards present
  assert.ok(report.data.competitors.scorecards.some(sc => sc.sourceName === 'IranTimer'));
  assert.ok(report.data.competitors.scorecards.some(sc => sc.sourceName === 'Torob'));

  // Channels & UTM campaign
  assert.equal(report.data.channels[0].channel, 'instagram');
  assert.equal(report.data.campaigns[0].campaign, 'spring-orig');

  // Conversion leaks diagnose Omega (overpriced + missing_seo + short_description)
  const omegaLeak = report.data.conversionLeaks.find(l => l.watchId === omega.id);
  assert.ok(omegaLeak && omegaLeak.issues.includes('overpriced') && omegaLeak.issues.includes('missing_seo') && omegaLeak.issues.includes('short_description'));

  // Promote winners includes Tissot PRX (price advantage + add to cart)
  const prxWinner = report.data.promoteWinners.find(w => w.watchId === tissot.id);
  assert.ok(prxWinner && prxWinner.reasons.includes('price_advantage') && prxWinner.reasons.includes('high_cart_intent'));

  // Content gaps skip Tudor BB58 (already covered in published blog article), include Cartier Santos
  assert.equal(report.data.contentOpportunities.some(c => c.referenceCode === 'M79030N-0001'), false);
  assert.ok(report.data.contentOpportunities.some(c => c.referenceCode === 'WSSA0029'));

  // SEO audit catches Omega, skips complete Tissot
  assert.ok(report.data.seoAudit.some(s => s.watchId === omega.id));
  assert.equal(report.data.seoAudit.some(s => s.watchId === tissot.id), false);
  assert.equal(report.data.audienceReadiness.newsletterCount, 1);
  assert.ok(report.data.actionPlan.length >= 3);

  // Delete signal
  assert.equal((await req(`/api/admin/marketing/signals/${sig1.data.id}`, { role: 'admin', method: 'DELETE' })).status, 204);
  assert.equal((await req(`/api/admin/marketing/signals/${sig1.data.id}`, { role: 'admin', method: 'DELETE' })).status, 404);

  // Telegram /marketing command
  const bot = new TelegramBot(db, {}, {}, { TELEGRAM_ADMIN_CHAT_IDS: '999' });
  await bot.handle({ update_id: 9501, message: { chat: { id: 999, type: 'private' }, from: { id: 999 }, text: '/marketing' } });
  const outbox = (await pg.query("SELECT payload FROM notification_outbox WHERE dedupe_key = 'telegram-reply:9501'")).rows[0];
  assert.match(outbox.payload.text, /Overpriced vs competitors: 1/);
  assert.match(outbox.payload.text, /Top channel: instagram/);
});
