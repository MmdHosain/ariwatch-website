const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { createHash, randomBytes } = require('node:crypto');
const path = require('node:path');
const { createTestDb } = require('./helpers/pgliteAdapter.cjs');
const { createApp } = require('../dist/presentation/app');

function mcpClient(apiUrl, agentKey) {
  const child = spawn(process.execPath, [path.resolve(__dirname, '../../mcp/index.mjs')], {
    env: { ...process.env, ARIWATCH_API_URL: apiUrl, ARIWATCH_AGENT_KEY: agentKey },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let buffer = '';
  const pending = new Map();
  child.stdout.on('data', chunk => {
    buffer += chunk.toString();
    let idx;
    while ((idx = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      if (msg.id !== undefined && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    }
  });
  let nextId = 1;
  const request = (method, params) => new Promise((resolve, reject) => {
    const id = nextId++;
    const timer = setTimeout(() => reject(new Error(`MCP timeout for ${method}`)), 10_000);
    pending.set(id, msg => { clearTimeout(timer); resolve(msg); });
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
  });
  return { request, close: () => { child.kill(); } };
}

test('agent API keys are admin-managed, scoped to staff_catalog, revocable/expirable, and power stdio MCP', async t => {
  const { pg, db, close } = await createTestDb();
  const admin = (await pg.query("INSERT INTO users(mobile,role) VALUES('09120001001','admin') RETURNING id")).rows[0];
  const staff = (await pg.query("INSERT INTO users(mobile,role) VALUES('09120001002','staff_catalog') RETURNING id")).rows[0];
  const makeSession = async userId => {
    const tok = randomBytes(32).toString('base64url');
    await pg.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,NOW()+INTERVAL '1 day')", [createHash('sha256').update(tok).digest('hex'), userId]);
    return tok;
  };
  const adminToken = await makeSession(admin.id);
  const staffToken = await makeSession(staff.id);
  const server = createApp({ db }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const api = async (url, { method = 'GET', token, body } = {}) => {
    const res = await fetch(base + url, {
      method,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, data: await res.json().catch(() => null) };
  };

  assert.equal((await api('/api/admin/agent-keys', { token: staffToken })).status, 403);
  assert.equal((await api('/api/admin/agent-keys', { method: 'POST', token: staffToken, body: { name: 'Blocked' } })).status, 403);
  assert.equal((await api('/api/admin/agent-keys', { method: 'POST', token: adminToken, body: { name: 'Bad', expiresInDays: 999 } })).status, 400);

  const created = await api('/api/admin/agent-keys', { method: 'POST', token: adminToken, body: { name: 'Antigravity Agent', expiresInDays: 30 } });
  assert.equal(created.status, 201);
  assert.match(created.data.token, /^aw_agent_[0-9a-f]{48}$/);
  assert.equal(created.data.key.role, 'staff_catalog');
  const agentKey = created.data.token;

  const me = await api('/api/auth/me', { token: agentKey });
  assert.equal(me.status, 200);
  assert.equal(me.data.user.role, 'staff_catalog');
  assert.equal(me.data.user.mobile, 'agent:Antigravity Agent');

  for (const denied of ['/api/admin/orders', '/api/admin/settings', '/api/admin/users', '/api/admin/blog', '/api/admin/discounts', '/api/admin/agent-keys']) {
    assert.equal((await api(denied, { token: agentKey })).status, 403, `${denied} must deny agent key`);
  }
  assert.equal((await api('/api/auth/me', { token: 'aw_agent_invalid' })).status, 401);

  const mcp = mcpClient(base, agentKey);
  t.after(() => mcp.close());
  const initRes = await mcp.request('initialize', { protocolVersion: '2024-11-05' });
  assert.equal(initRes.result.serverInfo.name, 'ariwatch-catalog-mcp');
  assert.ok(typeof initRes.result.instructions === 'string' && initRes.result.instructions.length > 20);
  const toolsRes = await mcp.request('tools/list', {});
  const names = toolsRes.result.tools.map(item => item.name);
  for (const required of ['create_watch', 'get_demand_report', 'get_marketing_report', 'upsert_competitor_signals', 'create_original_draft_from_demand']) {
    assert.ok(names.includes(required), `missing stdio tool ${required}`);
  }

  const addRes = await mcp.request('tools/call', {
    name: 'create_watch',
    arguments: { name: 'MCP Rolex', description: 'Added by AI agent', price: 9500000, imageUrl: 'https://example.com/rolex.jpg', category: 'original', stockQuantity: 4 },
  });
  assert.equal(addRes.result.isError, undefined, addRes.result.content[0].text);
  const watch = JSON.parse(addRes.result.content[0].text);
  assert.equal(watch.name, 'MCP Rolex');

  const updRes = await mcp.request('tools/call', { name: 'update_watch', arguments: { id: watch.id, price: 9900000, stockQuantity: 7 } });
  assert.equal(JSON.parse(updRes.result.content[0].text).price, 9900000);

  const priceRes = await mcp.request('tools/call', {
    name: 'add_competitive_price',
    arguments: { watchId: watch.id, source: 'Competitor', url: 'https://competitor.example/rolex', priceToman: 10200000 },
  });
  assert.equal(priceRes.result.isError, undefined, priceRes.result.content[0].text);

  const delRes = await mcp.request('tools/call', { name: 'delete_watch', arguments: { id: watch.id } });
  assert.equal(JSON.parse(delRes.result.content[0].text).success, true);

  const sigRes = await mcp.request('tools/call', {
    name: 'upsert_competitor_signals',
    arguments: { signals: [{ sourceName: 'Torob', brand: 'Tudor', modelName: 'Black Bay 58 M79030N-0001', popularityScore: 85 }] },
  });
  assert.equal(JSON.parse(sigRes.result.content[0].text).upsertedCount, 1);
  const mktRes = await mcp.request('tools/call', { name: 'get_marketing_report', arguments: { days: 30 } });
  assert.ok(JSON.parse(mktRes.result.content[0].text).competitors.assortmentGaps.some(g => g.referenceCode === 'M79030N-0001'));
  const demRes = await mcp.request('tools/call', { name: 'get_demand_report', arguments: { days: 30 } });
  assert.ok(Array.isArray(JSON.parse(demRes.result.content[0].text).marketOpportunities));

  const keysList = await api('/api/admin/agent-keys', { token: adminToken });
  assert.ok(keysList.data[0].lastUsedAt, 'lastUsedAt must be recorded');

  const revoked = await api(`/api/admin/agent-keys/${created.data.key.id}`, { method: 'DELETE', token: adminToken });
  assert.equal(revoked.status, 200);
  assert.ok(revoked.data.revokedAt);
  assert.equal((await api('/api/auth/me', { token: agentKey })).status, 401);

  const exp = await api('/api/admin/agent-keys', { method: 'POST', token: adminToken, body: { name: 'Expired Agent', expiresInDays: 1 } });
  await pg.query("UPDATE agent_api_keys SET expires_at=NOW()-INTERVAL '1 minute' WHERE id=$1", [exp.data.key.id]);
  assert.equal((await api('/api/auth/me', { token: exp.data.token })).status, 401);
});
