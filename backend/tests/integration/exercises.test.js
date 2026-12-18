const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const mongoose = require('mongoose');
const { createApp } = require('../../src/app');
const Exercise = require('../../src/models/Exercise');
const { seedExerciseLibrary } = require('../../src/seeds/exercises');

let server;
let baseUrl;
let beforeSeed;
let firstSeed;
let secondSeed;
let idsRemainStable;

async function request(path = '', query) {
  const params = new URLSearchParams(query);
  const response = await fetch(`${baseUrl}/exercises${path}${params.size ? `?${params}` : ''}`);
  return { status: response.status, body: await response.json() };
}

async function ids() {
  const rows = await Exercise.find().sort({ slug: 1 }).select('_id').lean();
  return rows.map((row) => row._id.toString()).join(',');
}

before(async () => {
  const uri = process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27018';
  const dbName = `strictfit_test_${randomBytes(8).toString('hex')}`;
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 5000 });
  server = createApp({ jwtSecret: randomBytes(32).toString('hex') }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  beforeSeed = await request();
  firstSeed = await seedExerciseLibrary();
  const earlier = await ids();
  secondSeed = await seedExerciseLibrary();
  idsRemainStable = earlier === await ids();
});

after(async () => {
  try {
    if (server?.listening) await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  } finally {
    await mongoose.disconnect();
  }
});

test('Thư viện rỗng trả 200. Seed lặp giữ nguyên 53 ObjectId', async () => {
  assert.equal(beforeSeed.status, 200);
  assert.equal(beforeSeed.body.data.total, 0);
  assert.deepEqual(beforeSeed.body.data.items, []);
  assert.deepEqual(firstSeed, { total: 53, inserted: 53, matched: 0 });
  assert.deepEqual(secondSeed, { total: 53, inserted: 0, matched: 53 });
  assert.ok(idsRemainStable);
  assert.equal(await Exercise.countDocuments(), 53);
});

test('Tìm theo tên Anh, tên Việt có dấu và không dấu', async () => {
  const accented = await request('', { q: 'Đẩy ngực' });
  const unsigned = await request('', { q: 'day nguc' });
  const english = await request('', { q: 'bench press' });
  assert.equal(accented.status, 200);
  assert.ok(accented.body.data.total > 1);
  assert.deepEqual(accented.body.data, unsigned.body.data);
  assert.equal(english.body.data.total, 1);
  assert.equal(english.body.data.items[0].slug, 'barbell-bench-press');

  const empty = await request('', { q: 'nonexistent range' });
  assert.equal(empty.body.data.total, 0);
  assert.deepEqual(empty.body.data.items, []);
});

test('Ghép các bộ lọc, bao gồm bodyweight và Cardio theo thời gian', async () => {
  const filtered = await request('', {
    muscleGroup: 'chest', equipment: 'barbell', workoutType: 'strength', difficulty: 'intermediate',
  });
  assert.equal(filtered.status, 200);
  assert.equal(filtered.body.data.total, 1);
  assert.equal(filtered.body.data.items[0].slug, 'barbell-bench-press');

  const cardio = await request('', { equipment: 'bodyweight', workoutType: 'cardio' });
  assert.equal(cardio.status, 200);
  assert.equal(cardio.body.data.total, 4);
  assert.ok(cardio.body.data.items.every((item) => (
    item.equipment.length === 0 && item.muscleGroup === 'cardio' && item.prescription.target.unit === 'seconds'
  )));
});

test('Phân trang có thứ tự ổn định và giới hạn hợp lệ', async () => {
  const pages = await Promise.all([1, 2, 3].map((page) => request('', { page, limit: '20' })));
  const data = pages.map(({ body }) => body.data);
  assert.deepEqual(data.map(({ total }) => total), [53, 53, 53]);
  assert.deepEqual(data.map(({ items }) => items.length), [20, 20, 13]);
  assert.deepEqual(data.map(({ hasMore }) => hasMore), [true, true, false]);
  const displayed = data.flatMap(({ items }) => items.map((item) => item.id));
  assert.equal(new Set(displayed).size, 53);
  const invalid = await request('', { limit: '51' });
  assert.equal(invalid.status, 400);
  assert.ok(invalid.body.error.fields.limit);
});

test('Chi tiết có hướng dẫn, thông số, khóa minh họa và xử lý ID sai', async () => {
  const { body } = await request('', { q: 'side plank' });
  const item = body.data.items[0];
  assert.equal(item.slug, 'side-plank');
  assert.ok(!Object.hasOwn(item, 'instructions'));
  const detail = await request(`/${item.id}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.data.instructions.length, 3);
  assert.equal(detail.body.data.illustrationKey, 'core');
  assert.equal(detail.body.data.prescription.target.unit, 'seconds');
  assert.ok(detail.body.data.prescription.perSide);
  assert.ok(!Object.hasOwn(detail.body.data, 'searchText'));

  assert.equal((await request('/invalid-id')).status, 400);
  const absent = await request(`/${new mongoose.Types.ObjectId()}`);
  assert.equal(absent.status, 404);
  assert.equal(absent.body.error.code, 'EXERCISE_NOT_FOUND');
});

test('Client Axios của mobile lấy kết quả lọc và tải chi tiết qua HTTP thật', async () => {
  process.env.EXPO_PUBLIC_API_URL = baseUrl;
  const { exerciseApi } = await import('../../../mobile/src/api/exercises.mjs');
  const list = await exerciseApi.list({ q: 'đạp xe', equipment: 'stationary_bike', limit: 2 });
  assert.equal(list.total, 1);
  const detail = await exerciseApi.get(list.items[0].id);
  assert.equal(detail.slug, 'stationary-cycling');
  assert.ok(detail.instructions.every(({ vi, en }) => vi && en));
});
