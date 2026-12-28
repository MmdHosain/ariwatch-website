const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash, randomBytes } = require('node:crypto');
const { createTestDb } = require('./helpers/pgliteAdapter.cjs');
const { createApp } = require('../dist/presentation/app');

test('remote Streamable HTTP MCP (/mcp and /api/mcp) supports catalog tools and drafts', async t => {
  const { pg, db, close } = await createTestDb();
  const admin = (await pg.query("INSERT INTO users(mobile,role) VALUES('09120001011','admin') RETURNING id")).rows[0];
  const customer = (await pg.query("INSERT INTO users(mobile,role) VALUES('09120001013','user') RETURNING id")).rows[0];
  const makeSession = async userId => {
    const tok = randomBytes(32).toString('base64url');
    await pg.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,NOW()+INTERVAL '1 day')", [createHash('sha256').update(tok).digest('hex'), userId]);
    return tok;
  };
  const adminToken = await makeSession(admin.id);
  const customerToken = await makeSession(customer.id);
  const server = createApp({ db }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await close(); });
  const base = `http://127.0.0.1:${server.address().port}`;

  const created = await fetch(`${base}/api/admin/agent-keys`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Remote Agent', expiresInDays: 30 }),
  }).then(r => r.json());
  const agentKey = created.token;

  const postMcp = async (endpoint, token, payload) => {
    const res = await fetch(base + endpoint, {
      method: 'POST',
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return { status: res.status, data: await res.json().catch(() => null) };
  };

  assert.equal((await postMcp('/mcp', null, { jsonrpc: '2.0', id: 1, method: 'ping' })).status, 401);
  assert.equal((await postMcp('/mcp', customerToken, { jsonrpc: '2.0', id: 1, method: 'ping' })).status, 403);

  const getMcp = await fetch(`${base}/mcp`, { headers: { Authorization: `Bearer ${agentKey}` } });
  assert.equal(getMcp.status, 405);
  assert.match(getMcp.headers.get('allow') || '', /POST/);
  assert.equal((await fetch(`${base}/mcp`, { method: 'DELETE', headers: { Authorization: `Bearer ${agentKey}` } })).status, 204);

  const remoteInit = await postMcp('/mcp', agentKey, { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } });
  assert.equal(remoteInit.status, 200);
  assert.equal(remoteInit.data.result.protocolVersion, '2025-03-26');
  assert.equal(remoteInit.data.result.serverInfo.name, 'ariwatch-catalog-mcp');
  assert.ok(remoteInit.data.result.instructions.includes('toman'));

  assert.equal((await postMcp('/mcp', agentKey, { jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202);
  const remoteTools = await postMcp('/mcp', agentKey, { jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.equal(remoteTools.data.result.tools.length, 15);
  assert.deepEqual((await postMcp('/api/mcp', agentKey, { jsonrpc: '2.0', id: 3, method: 'ping' })).data.result, {});

  const batchRes = await postMcp('/mcp', agentKey, [{ jsonrpc: '2.0', id: 4, method: 'ping' }, { jsonrpc: '2.0', method: 'notifications/initialized' }]);
  assert.equal(batchRes.data.length, 1);
  assert.equal(batchRes.data[0].id, 4);

  const remoteMe = await postMcp('/mcp', agentKey, { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'verify_agent_access', arguments: {} } });
  assert.equal(JSON.parse(remoteMe.data.result.content[0].text).user.mobile, 'agent:Remote Agent');

  const draftRes = await postMcp('/mcp', agentKey, {
    jsonrpc: '2.0', id: 6, method: 'tools/call',
    params: { name: 'create_watch', arguments: { name: 'Draft Omega', description: 'Original draft', category: 'original', status: 'draft' } },
  });
  const draftWatch = JSON.parse(draftRes.data.result.content[0].text);
  assert.equal(draftWatch.status, 'draft');
  assert.equal(draftWatch.price, null);

  const remoteList = await postMcp('/mcp', agentKey, { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'list_watches', arguments: { q: 'Omega' } } });
  assert.ok(JSON.parse(remoteList.data.result.content[0].text).some(item => item.id === draftWatch.id));

  const remoteGet = await postMcp('/mcp', agentKey, { jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'get_watch', arguments: { id: draftWatch.id } } });
  assert.equal(JSON.parse(remoteGet.data.result.content[0].text).id, draftWatch.id);

  const remoteUpdate = await postMcp('/mcp', agentKey, {
    jsonrpc: '2.0', id: 9, method: 'tools/call',
    params: { name: 'update_watch', arguments: { id: draftWatch.id, status: 'published', price: 15000000, imageUrl: 'https://example.com/omega.jpg', stockQuantity: 9 } },
  });
  assert.equal(JSON.parse(remoteUpdate.data.result.content[0].text).stockQuantity, 9);

  const remoteBadSale = await postMcp('/mcp', agentKey, { jsonrpc: '2.0', id: 10, method: 'tools/call', params: { name: 'update_watch', arguments: { id: draftWatch.id, salePrice: 12000000 } } });
  assert.equal(remoteBadSale.data.result.isError, true);

  const remoteAddPrice = await postMcp('/mcp', agentKey, {
    jsonrpc: '2.0', id: 11, method: 'tools/call',
    params: { name: 'add_competitive_price', arguments: { watchId: draftWatch.id, source: 'Remote Store', url: 'https://competitor.example/omega', priceToman: 16000000 } },
  });
  assert.equal(remoteAddPrice.data.result.isError, undefined);

  const remotePrices = await postMcp('/mcp', agentKey, { jsonrpc: '2.0', id: 12, method: 'tools/call', params: { name: 'list_competitive_prices', arguments: {} } });
  assert.ok(JSON.parse(remotePrices.data.result.content[0].text).some(row => row.watchId === draftWatch.id));

  const remoteDel = await postMcp('/mcp', agentKey, { jsonrpc: '2.0', id: 13, method: 'tools/call', params: { name: 'delete_watch', arguments: { id: draftWatch.id } } });
  assert.equal(JSON.parse(remoteDel.data.result.content[0].text).success, true);

  // Demand & Marketing intelligence tools over remote MCP
  const demandReq = (await pg.query(
    "INSERT INTO watch_demand_requests(brand,model_query,reference_code,normalized_key,status) VALUES('Cartier','Santos Medium','WSSA0029','ref:wssa0029','new') RETURNING id"
  )).rows[0];
  const callTool = async (id, name, args) => {
    const res = await postMcp('/mcp', agentKey, { jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
    assert.equal(res.data.result.isError, undefined, res.data.result.content[0].text);
    return JSON.parse(res.data.result.content[0].text);
  };
  const upsertRes = await callTool(20, 'upsert_competitor_signals', {
    signals: [{ sourceName: 'IranTimer', sourceType: 'competitor_store', signalKind: 'competitor_bestseller', brand: 'Cartier', modelName: 'Santos Medium WSSA0029', priceToman: 490000000, popularityScore: 88 }],
  });
  assert.equal(upsertRes.upsertedCount, 1);
  const sigList = await callTool(21, 'list_competitor_signals', {});
  assert.equal(sigList.length, 1);
  const mktReport = await callTool(22, 'get_marketing_report', { days: 30 });
  assert.ok(mktReport.competitors.assortmentGaps.some(g => g.referenceCode === 'WSSA0029'));
  const demReport = await callTool(23, 'get_demand_report', { days: 30 });
  assert.ok(demReport.requests.some(r => r.id === demandReq.id));
  const createdDraft = await callTool(24, 'create_original_draft_from_demand', { brand: 'Cartier', modelQuery: 'Santos Medium', referenceCode: 'WSSA0029', requestIds: [demandReq.id] });
  assert.equal(createdDraft.watch.status, 'draft');
  assert.equal(createdDraft.linkedRequestCount, 1);
  const updReq = await callTool(25, 'update_demand_request', { id: demandReq.id, status: 'reviewing', adminNotes: 'Via MCP' });
  assert.equal(updReq.status, 'reviewing');
  const delSig = await callTool(26, 'delete_competitor_signal', { id: sigList[0].id });
  assert.equal(delSig.success, true);

  await fetch(`${base}/api/admin/agent-keys/${created.key.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } });
  assert.equal((await postMcp('/mcp', agentKey, { jsonrpc: '2.0', id: 27, method: 'ping' })).status, 401);
});
