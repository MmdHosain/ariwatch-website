const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PGlite } = require('@electric-sql/pglite');
const { applySchema } = require('./helpers/schema.cjs');
const { createApp } = require('../dist/presentation/app');

test('administrator password login is server-configured and registration cannot grant admin', async t => {
  const mobile = '09125550000';
  const userPassword = 'user-password';
  const adminPassword = 'correct-admin-password';
  process.env.ADMIN_MOBILES = mobile;
  process.env.ADMIN_PASSWORD = adminPassword;
  process.env.NODE_ENV = 'test';

  const pg = new PGlite();
  let server;
  t.after(async () => {
    delete process.env.ADMIN_PASSWORD;
    if (server) await new Promise(resolve => server.close(resolve));
    await pg.close();
  });
  await applySchema(pg);
  const adapter = executor => async (sql, params = []) => {
    const result = await executor.query(sql, params);
    return { ...result, rowCount: result.affectedRows ?? result.rows.length };
  };
  const db = { query: adapter(pg), transaction: work => pg.transaction(tx => work({ query: adapter(tx) })) };
  server = createApp({ db }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const api = (path, body) => fetch(base + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).then(async response => ({ status: response.status, data: await response.json().catch(() => null) }));

  const registered = await api('/api/auth/register', { mobile, password: userPassword });
  assert.equal(registered.status, 200);
  assert.equal(registered.data.user.role, 'user', 'registration must never grant the administrator role');

  const signedIn = await api('/api/auth/login', { mobile, password: userPassword });
  assert.equal(signedIn.status, 200);
  assert.equal(signedIn.data.user.role, 'user', 'password login must not promote a mobile listed in ADMIN_MOBILES');

  assert.equal((await api('/api/auth/admin-login', { mobile, password: 'wrong-password' })).status, 401);
  assert.equal((await api('/api/auth/admin-login', { mobile: '09125550001', password: adminPassword })).status, 401);

  const admin = await api('/api/auth/admin-login', { mobile, password: adminPassword });
  assert.equal(admin.status, 200);
  assert.equal(admin.data.user.role, 'admin');
  const me = await fetch(base + '/api/auth/me', { headers: { Authorization: `Bearer ${admin.data.token}` } });
  assert.equal((await me.json()).user.role, 'admin');

  assert.equal((await api('/api/auth/login', { mobile, password: userPassword })).status, 401, 'admin login replaces any earlier password');
  assert.equal((await api('/api/auth/login', { mobile, password: adminPassword })).data.user.role, 'admin');

  delete process.env.ADMIN_PASSWORD;
  const unconfigured = await api('/api/auth/admin-login', { mobile, password: adminPassword });
  assert.equal(unconfigured.status, 503, 'admin password login is disabled when the server secret is missing');
});
