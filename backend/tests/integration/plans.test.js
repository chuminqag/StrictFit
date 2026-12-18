const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const mongoose = require('mongoose');
const { createApp } = require('../../src/app');
const User = require('../../src/models/User');
const UserProfile = require('../../src/models/UserProfile');
const WorkoutPlan = require('../../src/models/WorkoutPlan');
const { seedExerciseLibrary } = require('../../src/seeds/exercises');

const secret = randomBytes(32).toString('hex');
const password = randomBytes(12).toString('hex');
const profile = {
  age: 28, sex: 'male', heightCm: 175, currentWeightKg: 73, targetWeightKg: 73,
  goal: 'maintenance', level: 'intermediate', location: 'gym', sessionsPerWeek: 3,
  minutesPerSession: 45, equipment: ['dumbbells', 'barbell', 'bench', 'exercise_machine'],
};
let server;
let baseUrl;

before(async () => {
  const uri = process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27018';
  await mongoose.connect(uri, { dbName: `strictfit_test_${randomBytes(8).toString('hex')}`, serverSelectionTimeoutMS: 5000 });
  await Promise.all([User.init(), UserProfile.init(), WorkoutPlan.init(), seedExerciseLibrary()]);
  server = createApp({ jwtSecret: secret }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  try {
    if (server?.listening) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  } finally {
    await mongoose.disconnect();
  }
});

async function request(path, { method = 'GET', token, data } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(data ? { 'Content-Type': 'application/json' } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  return { status: response.status, body: await response.json() };
}

async function account(name, training = profile) {
  const result = await request('/auth/register', { method: 'POST', data: {
    fullName: 'Tài khoản tập luyện kiểm thử', email: `${name}@example.test`, password,
  } });
  assert.equal(result.status, 201);
  const { token } = result.body.data;
  if (training) assert.equal((await request('/profile', { method: 'PUT', token, data: training })).status, 200);
  return token;
}

async function draft(token) {
  const result = await request('/plans/generate', { method: 'POST', token });
  assert.equal(result.status, 200);
  return result.body.data;
}

function confirm(token, data) {
  return request('/plans', { method: 'POST', token, data });
}

test('Yêu cầu đăng nhập và hồ sơ trước khi tạo. API giáo án rỗng trả null', async () => {
  assert.equal((await request('/plans/active')).status, 401);
  const token = await account('empty-profile', null);
  const empty = await request('/plans/active', { token });
  assert.equal(empty.body.data, null);
  const response = await request('/plans/generate', { method: 'POST', token });
  assert.equal(response.status, 422);
  assert.equal(response.body.error.code, 'PROFILE_REQUIRED');
});

test('Xem trước không lưu. Xác nhận đồng thời cùng bản chỉ công bố một giáo án', async () => {
  const token = await account('preview');
  const { previewToken, plan } = await draft(token);
  assert.equal(plan.sessions.length, 28);
  assert.equal((await request('/plans/active', { token })).body.data, null);
  assert.equal((await confirm(token, { plan })).status, 400);
  assert.equal((await request('/auth/me', { token: previewToken })).status, 401);

  const results = await Promise.all([confirm(token, { previewToken }), confirm(token, { previewToken })]);
  assert.deepEqual(results.map(({ status }) => status), [201, 201]);
  assert.equal(results[0].body.data.id, results[1].body.data.id);
  assert.equal((await request('/plans', { token })).body.data.items.length, 1);

  const other = await account('plan-other');
  const owned = results[0].body.data;
  assert.equal((await request(`/plans/${owned.id}`, { token: other })).status, 404);
  const first = owned.sessions.find((day) => day.workoutType === 'strength').exercises[0];
  assert.equal((await request(`/plans/replacements/${first.exerciseId}?planId=${owned.id}`, { token: other })).status, 404);
  assert.equal((await confirm(other, { previewToken })).status, 409);
});

test('Thay bài và chỉnh mục tiêu được kiểm tra trước khi lưu phiên bản mới', async () => {
  const token = await account('edit');
  const { previewToken, plan } = await draft(token);
  const session = plan.sessions.find((day) => day.workoutType === 'strength');
  const first = session.exercises[0];
  const snapshot = plan.exerciseSnapshots.find((item) => item.exerciseId === first.exerciseId);
  const filters = new URLSearchParams({ muscleGroup: snapshot.muscleGroup, workoutType: 'strength', limit: 50 });
  const catalog = (await request(`/exercises?${filters}`)).body.data.items;
  const replacement = catalog.find((entry) => !session.exercises.some((item) => item.exerciseId === entry.id) &&
    entry.equipment.every((item) => profile.equipment.includes(item)) && entry.difficulty !== 'advanced');
  assert.ok(replacement);
  const options = await request(`/plans/replacements/${first.exerciseId}`, { token });
  assert.equal(options.status, 200);
  assert.ok(options.body.data.some((entry) => entry.id === replacement.id));
  assert.ok(options.body.data.every((entry) => entry.id !== first.exerciseId));
  const changes = [{ date: session.date, slot: 0, exerciseId: replacement.id, sets: 2 }];

  const preview = await request('/plans/preview', { method: 'POST', token, data: { previewToken, changes } });
  assert.equal(preview.status, 200);
  assert.equal(preview.body.data.sessions.find((day) => day.date === session.date).exercises[0].exerciseId, replacement.id);
  assert.equal((await request('/plans/active', { token })).body.data, null);

  const saved = await confirm(token, { previewToken, changes });
  assert.equal(saved.status, 201);
  const planId = saved.body.data.id;
  const invalid = await request(`/plans/${planId}`, { method: 'PUT', token, data: {
    changes: [{ date: session.date, slot: 0, sets: 10, targetMax: 100 }],
  } });
  assert.equal(invalid.status, 422);
  const update = await request(`/plans/${planId}`, { method: 'PUT', token, data: {
    changes: [{ date: session.date, slot: 0, sets: 1 }],
  } });
  assert.equal(update.status, 200);
  assert.equal(update.body.data.previousPlanId, planId);
  assert.equal(update.body.data.cycleId, saved.body.data.cycleId);
  assert.equal(update.body.data.sessions.find((day) => day.date === session.date).exercises[0].sets, 1);

  const prior = await request(`/plans/${planId}`, { token });
  assert.equal(prior.body.data.isActive, false);
  assert.equal(prior.body.data.sessions.find((day) => day.date === session.date).exercises[0].sets, 2);
  const active = await request('/plans/active', { token });
  assert.equal(active.body.data.id, update.body.data.id);
});

test('Hai bản cạnh tranh một phiên bản và bản xem trước cũ sau khi sửa hồ sơ', async () => {
  const token = await account('race');
  const first = await draft(token);
  const second = await draft(token);
  const results = await Promise.all([
    confirm(token, { previewToken: first.previewToken }),
    confirm(token, { previewToken: second.previewToken }),
  ]);
  assert.deepEqual(results.map(({ status }) => status).sort(), [201, 409]);
  const previous = results.find(({ status }) => status === 201).body.data;

  const outdated = await draft(token);
  await request('/profile', { method: 'PUT', token, data: { ...profile, minutesPerSession: 30 } });
  assert.equal((await confirm(token, { previewToken: outdated.previewToken })).status, 409);
  const fresh = await draft(token);
  assert.equal(fresh.activePlanId, previous.id);
  assert.equal((await request('/plans/active', { token })).body.data.id, previous.id);
  const saved = await confirm(token, { previewToken: fresh.previewToken });
  assert.equal(saved.status, 201);
  assert.notEqual(saved.body.data.cycleId, previous.cycleId);
  const history = await request('/plans', { token });
  assert.deepEqual(history.body.data.items.map((item) => item.isActive), [true, false]);
});

test('Client Axios mobile tạo, xác nhận và đọc giáo án qua HTTP thật', async () => {
  const token = await account('mobile');
  process.env.EXPO_PUBLIC_API_URL = baseUrl;
  const { planApi } = await import('../../../mobile/src/api/plans.mjs');
  const generated = await planApi.generate(token);
  assert.equal(await planApi.active(token), null);
  const saved = await planApi.confirm(token, { previewToken: generated.previewToken });
  assert.equal((await planApi.get(token, saved.id)).sessions.length, 28);
  assert.equal((await planApi.list(token)).items[0].id, saved.id);
});
