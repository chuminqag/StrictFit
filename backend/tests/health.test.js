const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const { test } = require('node:test');
const { createApp } = require('../src/app');
const { readConfig } = require('../src/config/env');

const jwtSecret = randomBytes(32).toString('hex');

async function startTestServer(t, checkDatabase) {
  const server = createApp({ jwtSecret, checkDatabase }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  return `http://127.0.0.1:${server.address().port}`;
}

test('health check báo sẵn sàng và tắt lưu cache', async (t) => {
  const base = await startTestServer(t, async () => true);
  const response = await fetch(`${base}/api/health`);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), {
    success: true,
    data: { service: 'strictfit-api', status: 'ok', database: 'connected' },
  });
});

test('health check báo 503 khi MongoDB chưa sẵn sàng', async (t) => {
  const base = await startTestServer(t, async () => false);
  const response = await fetch(`${base}/api/health`);

  assert.equal(response.status, 503);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal((await response.json()).error.code, 'DATABASE_UNAVAILABLE');
});

test('đường dẫn không tồn tại dùng định dạng lỗi chung', async (t) => {
  const base = await startTestServer(t, async () => true);
  const response = await fetch(`${base}/api/unknown`);

  assert.equal(response.status, 404);
  assert.equal((await response.json()).error.code, 'NOT_FOUND');
});

test('JSON lỗi trả 400', async (t) => {
  const base = await startTestServer(t, async () => true);
  const response = await fetch(`${base}/api/unknown`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{',
  });

  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'INVALID_JSON');
});

test('cấu hình đọc được URI Atlas và dùng port mặc định', () => {
  const result = readConfig({ MONGODB_URI: 'mongodb+srv://cluster.example/strictfit', JWT_SECRET: jwtSecret });

  assert.equal(result.mongoUri, 'mongodb+srv://cluster.example/strictfit');
  assert.equal(result.port, 4000);
  assert.equal(result.host, '0.0.0.0');
});

test('cấu hình từ chối URI và cổng không hợp lệ', () => {
  assert.throws(() => readConfig({ MONGODB_URI: 'http://localhost' }), /MONGODB_URI/);
  assert.throws(() => readConfig({
    MONGODB_URI: 'mongodb://127.0.0.1/strictfit',
    PORT: '65536',
  }), /PORT/);
});
