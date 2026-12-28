const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes, createHash } = require('node:crypto');
const { createTestDb } = require('./helpers/pgliteAdapter.cjs');
const { createApp } = require('../dist/presentation/app');

async function seedSessions(pg) {
  const tokens = {}, userIds = {};
  for (const [i, role] of ['admin', 'user', 'staff_orders', 'staff_catalog'].entries()) {
    const user = (await pg.query('INSERT INTO users(mobile, role) VALUES($1, $2) RETURNING id', [`0912777000${i}`, role])).rows[0];
    userIds[role] = user.id;
    const token = randomBytes(32).toString('base64url');
    tokens[role] = token;
    await pg.query("INSERT INTO sessions(token_hash, user_id, expires_at) VALUES($1, $2, NOW() + INTERVAL '1 day')",
      [createHash('sha256').update(token).digest('hex'), user.id]);
  }
  return { tokens, userIds };
}

test('demand search logging, dedupe, request intake, report aggregation, permissions, and draft creation', async t => {
  const { pg, db, close } = await createTestDb();
  let server;
  t.after(async () => { if (server) await new Promise(r => server.close(r)); await close(); });
  const { tokens, userIds } = await seedSessions(pg);

  const publishedOrig = (await pg.query(
    "INSERT INTO watches(name, description, price, image_url, category, status, stock_quantity, sku) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id",
    ['Tissot PRX Powermatic 80', 'Original Swiss watch', 65000000, '/resourses/prx.jpg', 'original', 'published', 0, 'TISSOT-T137.407.11.041.00']
  )).rows[0];
  await pg.query(
    "INSERT INTO watches(name, description, price, image_url, category, status, stock_quantity) VALUES($1,$2,$3,$4,$5,$6,$7)",
    ['Rolex Submariner High Copy', 'Non-original copy', 12000000, '/resourses/sub.jpg', 'highcopy', 'published', 5]
  );
  await pg.query('INSERT INTO stock_alerts(user_id, watch_id) VALUES($1, $2)', [userIds.user, publishedOrig.id]);
  await pg.query('INSERT INTO wishlist_items(user_id, watch_id) VALUES($1, $2)', [userIds.user, publishedOrig.id]);
  await pg.query("INSERT INTO analytics_events(event_type, visitor_hash, session_id, path, lang, watch_id) VALUES('watch_view',$1,'sess-1',$2,'fa',$3)", ['a'.repeat(64), `/fa/watches/${publishedOrig.id}`, publishedOrig.id]);
  await pg.query("INSERT INTO analytics_events(event_type, visitor_hash, session_id, path, lang, watch_id) VALUES('add_to_cart',$1,'sess-1',$2,'fa',$3)", ['a'.repeat(64), `/fa/watches/${publishedOrig.id}`, publishedOrig.id]);
  await pg.query("INSERT INTO concierge_requests(name, email, model, message, lang) VALUES('Sara','sara@example.com','Omega Speedmaster 310.30.42.50.01.001','Looking for original box and papers.','fa')");

  server = createApp({ db }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const req = async (path, { role, method = 'GET', body, headers = {} } = {}) => {
    const res = await fetch(origin + path, {
      method,
      headers: { ...(role ? { Authorization: `Bearer ${tokens[role]}` } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, data: await res.json(), cache: res.headers.get('Cache-Control') };
  };
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/125.0.0.0 Safari/537.36';

  const botRes = await req('/api/demand/search', { method: 'POST', headers: { 'user-agent': 'Googlebot/2.1' }, body: { query: 'امگا اسپیدمستر', resultCount: 0, originalResultCount: 0 } });
  assert.equal(botRes.status, 202); assert.equal(botRes.data.recorded, false);

  const s1 = await req('/api/demand/search', { method: 'POST', headers: { 'user-agent': ua }, body: { query: 'رولکس سابمارینر 126610LN', categoryFilter: 'all', resultCount: 1, originalResultCount: 0, lang: 'fa', visitorId: 'vis-demand-1' } });
  assert.equal(s1.status, 202); assert.equal(s1.data.recorded, true);
  const s1Dup = await req('/api/demand/search', { method: 'POST', headers: { 'user-agent': ua }, body: { query: 'رولکس سابمارینر 126610LN', categoryFilter: 'all', resultCount: 1, originalResultCount: 0, lang: 'fa', visitorId: 'vis-demand-1' } });
  assert.equal(s1Dup.data.recorded, false);
  const s2 = await req('/api/demand/search', { method: 'POST', headers: { 'user-agent': ua }, body: { query: 'امگا 310.30.42.50.01.001', categoryFilter: 'original', resultCount: 0, originalResultCount: 0, lang: 'fa', visitorId: 'vis-demand-2' } });
  assert.equal(s2.data.recorded, true);

  assert.equal((await req('/api/demand/requests', { method: 'POST', headers: { 'user-agent': ua }, body: { brand: 'Omega', modelQuery: 'Speedmaster', budgetToman: -10 } })).status, 400);
  assert.equal((await req('/api/demand/requests', { method: 'POST', headers: { 'user-agent': ua }, body: { brand: 'Omega', modelQuery: 'Speedmaster', contact: 'bad-contact' } })).status, 400);

  const d1 = await req('/api/demand/requests', {
    method: 'POST', headers: { 'user-agent': ua },
    body: { brand: 'امگا', modelQuery: 'Omega Speedmaster Moonwatch 310.30.42.50.01.001', budgetToman: 550000000, customerName: 'Ali', contact: '09121234567', notes: 'Sapphire', source: 'zero_search', lang: 'fa', visitorId: 'vis-demand-3' },
  });
  assert.equal(d1.status, 201); assert.equal(d1.data.brand, 'Omega'); assert.equal(d1.data.referenceCode, '310.30.42.50.01.001');

  assert.equal((await req('/api/admin/demand/report')).status, 401);
  assert.equal((await req('/api/admin/demand/report', { role: 'user' })).status, 403);
  assert.equal((await req('/api/admin/demand/report', { role: 'staff_orders' })).status, 403);
  assert.equal((await req(`/api/admin/demand/requests/${d1.data.id}`, { role: 'staff_orders', method: 'PATCH', body: { status: 'reviewing' } })).status, 403);
  assert.equal((await req('/api/admin/demand/create-draft', { role: 'user', method: 'POST', body: { brand: 'Tudor', modelQuery: 'Black Bay 58' } })).status, 403);

  const report = await req('/api/admin/demand/report?days=30', { role: 'staff_catalog' });
  assert.equal(report.status, 200); assert.equal(report.cache, 'no-store');
  assert.equal(report.data.summary.unmetSearchCount, 2); assert.equal(report.data.summary.originalCatalogCount, 1);

  const omegaRow = report.data.missingWatches.find(m => m.referenceCode === '310.30.42.50.01.001');
  assert.ok(omegaRow);
  assert.equal(omegaRow.zeroResultSearches, 1); assert.equal(omegaRow.directRequests, 1);
  assert.equal(omegaRow.conciergeRequests, 1); assert.equal(omegaRow.avgBudgetToman, 550000000);

  assert.equal(report.data.restockPriorities.length, 1);
  assert.equal(report.data.restockPriorities[0].watchId, publishedOrig.id);
  assert.equal(report.data.restockPriorities[0].pendingStockAlerts, 1);
  assert.equal(report.data.restockPriorities[0].wishlistCount, 1);
  assert.equal(report.data.restockPriorities[0].views, 1);
  assert.equal(report.data.restockPriorities[0].addToCart, 1);

  const rolexGap = report.data.brandGaps.find(b => b.brand === 'Rolex');
  assert.ok(rolexGap && rolexGap.originalPublishedCount === 0 && rolexGap.zeroResultSearches === 1);

  const prxMarket = report.data.marketOpportunities.find(m => m.reference === 'T137.407.11.041.00');
  assert.equal(prxMarket.catalogStatus, 'published'); assert.equal(prxMarket.matchedWatchId, publishedOrig.id);
  const omegaMarket = report.data.marketOpportunities.find(m => m.reference === '310.30.42.50.01.001');
  assert.equal(omegaMarket.catalogStatus, 'missing'); assert.ok(omegaMarket.matchingSearches >= 1 && omegaMarket.matchingRequests >= 1);

  const draftRes = await req('/api/admin/demand/create-draft', {
    role: 'admin', method: 'POST',
    body: { brand: 'Omega', modelQuery: 'Speedmaster Moonwatch Professional', referenceCode: '310.30.42.50.01.001', approxUsdMsrp: 7000, normalizedKey: omegaRow.normalizedKey, requestIds: omegaRow.requestIds },
  });
  assert.equal(draftRes.status, 201); assert.equal(draftRes.data.watch.category, 'original');
  assert.equal(draftRes.data.watch.status, 'draft'); assert.equal(draftRes.data.linkedRequestCount, 1);

  const dupDraftRes = await req('/api/admin/demand/create-draft', {
    role: 'admin', method: 'POST',
    body: { brand: 'Omega', modelQuery: 'Speedmaster Moonwatch Copy 2', referenceCode: '310.30.42.50.01.001' },
  });
  assert.equal(dupDraftRes.status, 201); assert.equal(dupDraftRes.data.watch.sku, null);

  const patched = await req(`/api/admin/demand/requests/${d1.data.id}`, { role: 'staff_catalog', method: 'PATCH', body: { status: 'reviewing', adminNotes: 'Checking supplier' } });
  assert.equal(patched.status, 200); assert.equal(patched.data.status, 'reviewing'); assert.equal(patched.data.linkedWatchId, draftRes.data.watch.id);

  const reportAfter = await req('/api/admin/demand/report?days=30', { role: 'admin' });
  assert.equal(reportAfter.data.marketOpportunities.find(m => m.reference === '310.30.42.50.01.001').catalogStatus, 'draft');
});
