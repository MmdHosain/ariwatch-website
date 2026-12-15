const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const express = require('express');
const { createTestDb } = require('./helpers/pgliteAdapter.cjs');
const load = require('./helpers/load-source.cjs');
const { PostgresWatchRepository } = load(path.resolve(__dirname, '../src/infrastructure/repositories/PostgresWatchRepository.ts'));
const { createWatchRoutes } = load(path.resolve(__dirname, '../src/presentation/routes/watchRoutes.ts'));
const { quoteOrder } = load(path.resolve(__dirname, '../src/application/orders/quote.ts'));
const { errorHandler } = load(path.resolve(__dirname, '../src/presentation/middleware.ts'));

test('draft watches stay hidden from public storefront and checkout until published with price and image', async t => {
  const { pg, db, close } = await createTestDb();
  const staff = (await pg.query("INSERT INTO users(mobile, role) VALUES('09123334444', 'staff_catalog') RETURNING *")).rows[0];
  const customer = (await pg.query("INSERT INTO users(mobile, role) VALUES('09125556666', 'user') RETURNING *")).rows[0];
  const auth = {
    authenticate: async token => {
      if (token === 'staff') return staff;
      if (token === 'user') return customer;
      throw Object.assign(new Error('Invalid token'), { status: 401 });
    },
  };
  const repository = new PostgresWatchRepository(db);
  const app = express();
  app.use(express.json());
  app.use('/api/watches', createWatchRoutes(auth, repository));
  app.use(errorHandler);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await close(); });

  const req = async (url, method = 'GET', body, token) => {
    const headers = { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) };
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, { method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    return { status: res.status, data };
  };

  const created = await req('/api/watches', 'POST', {
    name: 'Omega Constellation 39', description: 'Original Omega draft', category: 'original', status: 'draft', sku: 'OMG-DRAFT-1',
  }, 'staff');
  assert.equal(created.status, 201);
  assert.equal(created.data.status, 'draft');
  assert.equal(created.data.price, null);
  assert.equal(created.data.imageUrl, '');
  assert.equal(created.data.stockQuantity, 0);

  assert.equal((await req('/api/watches')).data.length, 0);
  assert.equal((await req(`/api/watches/${created.data.id}`)).status, 404);
  assert.equal((await req('/api/watches?includeDrafts=true')).status, 401);
  assert.equal((await req('/api/watches?includeDrafts=true', 'GET', undefined, 'user')).status, 403);

  const staffList = await req('/api/watches?includeDrafts=true', 'GET', undefined, 'staff');
  assert.equal(staffList.status, 200);
  assert.equal(staffList.data.length, 1);
  assert.equal((await req(`/api/watches/${created.data.id}?includeDrafts=true`, 'GET', undefined, 'staff')).status, 200);

  await assert.rejects(
    quoteOrder(db, { items: [{ watchId: created.data.id, quantity: 1 }] }, client => new PostgresWatchRepository(client)),
    err => err.status === 409
  );

  const badPublish = await req(`/api/watches/${created.data.id}`, 'PUT', { status: 'published' }, 'staff');
  assert.equal(badPublish.status, 400);

  const published = await req(`/api/watches/${created.data.id}`, 'PUT', {
    status: 'published', price: 250000000, imageUrl: '/resourses/watch.jpg', stockQuantity: 2,
  }, 'staff');
  assert.equal(published.status, 200);
  assert.equal(published.data.status, 'published');
  assert.equal((await req('/api/watches')).data.length, 1);
});
