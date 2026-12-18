const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const mongoose = require('mongoose');
const { createApp } = require('../../src/app');
const User = require('../../src/models/User');
const UserProfile = require('../../src/models/UserProfile');
const WorkoutPlan = require('../../src/models/WorkoutPlan');
const DisciplineRules = require('../../src/models/DisciplineRules');
const { seedExerciseLibrary } = require('../../src/seeds/exercises');
const { weekday } = require('../../src/utils/localDates');

const secret = randomBytes(32).toString('hex');
const password = randomBytes(12).toString('hex');
const training = {
  age: 27, sex: 'male', heightCm: 170, currentWeightKg: 68, targetWeightKg: 65,
  goal: 'fat_loss', level: 'beginner', location: 'home',
  sessionsPerWeek: 3, minutesPerSession: 40, equipment: [],
};

let server;
let url;
before(async () => {
  await mongoose.connect(process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27018', {
    dbName: `strictfit_test_${randomBytes(8).toString('hex')}`, serverSelectionTimeoutMS: 5000,
  });
  await Promise.all([User.init(), UserProfile.init(), WorkoutPlan.init(), DisciplineRules.init(), seedExerciseLibrary()]);
  server = createApp({ jwtSecret: secret }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  try {
    if (server?.listening) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  } finally {
    await mongoose.disconnect();
  }
});

async function request(path, token, method = 'GET', data) {
  const response = await fetch(`${url}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(data ? { 'Content-Type': 'application/json' } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  return { status: response.status, body: await response.json() };
}

async function account(name) {
  const signup = await request('/auth/register', null, 'POST', {
    fullName: 'Kiểm thử kỷ luật', email: `${name}@example.test`, password,
  });
  assert.equal(signup.status, 201);
  const { token } = signup.body.data;
  assert.equal((await request('/profile', token, 'PUT', training)).status, 200);
  return token;
}

function cardioRule(day, overrides = {}) {
  return {
    name: 'Cardio theo ngày', workoutType: 'cardio', allowedDays: [day],
    minSessionsPerWeek: 1, maxSessionsPerWeek: 1, isActive: true, ...overrides,
  };
}

async function draft(token) {
  const result = await request('/plans/generate', token, 'POST');
  assert.equal(result.status, 200);
  return result.body.data;
}

async function confirm(token, previewToken) {
  const result = await request('/plans', token, 'POST', { previewToken });
  assert.equal(result.status, 201);
  return result.body.data;
}

function effectiveCardio(data) {
  return data.effective.find(({ workoutType }) => workoutType === 'cardio');
}

test('CRUD, kích hoạt quy tắc và quyền sở hữu theo JWT', async () => {
  assert.equal((await request('/rules', null)).status, 401);
  const token = await account('rules-owner');
  const other = await account('rules-other');
  const defaults = (await request('/rules', token)).body.data;
  assert.deepEqual(effectiveCardio(defaults).allowedDays, [6, 7]);

  const created = await request('/rules', token, 'POST', cardioRule(7));
  assert.equal(created.status, 201);
  const id = created.body.data.items[0].id;
  assert.deepEqual(effectiveCardio(created.body.data).allowedDays, [7]);
  assert.equal((await request(`/rules/${id}`, other, 'PUT', cardioRule(6))).status, 404);
  assert.equal((await request(`/rules/${id}`, other, 'DELETE')).status, 404);
  assert.deepEqual((await request('/rules', other)).body.data.items, []);

  const disabled = await request(`/rules/${id}`, token, 'PUT', cardioRule(7, { isActive: false }));
  assert.equal(disabled.status, 200);
  assert.deepEqual(effectiveCardio(disabled.body.data).allowedDays, [6, 7]);
  const removed = await request(`/rules/${id}`, token, 'DELETE');
  assert.deepEqual(removed.body.data.items, []);
});

test('Hai lần thêm quy tắc mâu thuẫn đồng thời chỉ lưu một lần', async () => {
  const token = await account('rules-race');
  const results = await Promise.all([6, 7].map((day) => request('/rules', token, 'POST', cardioRule(day))));
  assert.deepEqual(results.map(({ status }) => status).sort(), [201, 422]);
  const failure = results.find(({ status }) => status === 422);
  assert.equal(failure.body.error.code, 'DISCIPLINE_RULE_CONFLICT');
  assert.equal((await request('/rules', token)).body.data.items.length, 1);
});

test('Quy tắc động đổi ngày Cardio, khóa lịch cũ và làm cũ bản xem trước', async () => {
  const token = await account('disabled-day');
  const first = await draft(token);
  await confirm(token, first.previewToken);
  const before = (await request('/workouts', token)).body.data;
  const earlierCardio = before.days.find((row) => row.workoutType === 'cardio');
  assert.equal(weekday(earlierCardio.date), 6);
  const outdated = await draft(token);
  assert.equal((await request('/rules', token, 'POST', cardioRule(7))).status, 201);
  assert.equal((await request('/plans', token, 'POST', { previewToken: outdated.previewToken })).status, 409);

  const eligibility = await request(`/workouts/${earlierCardio.id}/eligibility`, token);
  assert.equal(eligibility.body.data.allowed, false);
  assert.equal(eligibility.body.data.code, 'RULE_DAY_BLOCKED');
  const published = await draft(token);
  assert.ok(published.plan.sessions.filter((row) => row.workoutType === 'cardio').every((row) => weekday(row.date) === 7));
});

test('Dời lịch kiểm tra ngày đích rồi lưu đúng một phiên bản khi gửi lại', async () => {
  const token = await account('move');
  const preview = await draft(token);
  await confirm(token, preview.previewToken);
  const original = (await request('/workouts', token)).body.data;
  const cardio = original.days.find((row) => row.workoutType === 'cardio');
  const detail = (await request(`/workouts/${cardio.id}`, token)).body.data;
  const path = `/workouts/${cardio.id}/reschedule`;
  assert.ok(detail.rescheduleDates.length > 0);
  const invalid = await request(path, token, 'POST', {
    planId: original.planId, targetDate: original.days[1].date,
  });
  assert.equal(invalid.status, 422);
  assert.equal(invalid.body.error.code, 'RULE_DAY_BLOCKED');

  const payload = { planId: original.planId, targetDate: detail.rescheduleDates[0], reason: 'Đổi lịch học' };
  const moved = await request(path, token, 'POST', payload);
  const replay = await request(path, token, 'POST', payload);
  assert.equal(moved.status, 200);
  assert.equal(replay.body.data.planId, moved.body.data.planId);

  const current = (await request('/workouts', token)).body.data;
  const origin = current.days.find((day) => day.id === cardio.id);
  const target = current.days.find((day) => day.date === payload.targetDate);
  assert.equal(origin.scheduleChange.kind, 'rescheduled_from');
  assert.equal(target.status, 'RESCHEDULED');
  assert.equal(target.scheduleChange.originDate, cardio.date);
  assert.equal(current.days.filter((day) => day.workoutType === 'cardio').length,
    original.days.filter((day) => day.workoutType === 'cardio').length);
  const history = (await request('/plans', token)).body.data;
  assert.equal(history.items.length, 2);
  assert.equal(history.items[0].source, 'rescheduled');
});

test('Nghỉ phục hồi, quyền sở hữu và client Axios mobile qua MongoDB thật', async () => {
  assert.equal((await request('/workouts/today', null)).status, 401);
  const token = await account('recovery');
  const other = await account('recovery-other');
  process.env.EXPO_PUBLIC_API_URL = url;
  const { ruleApi, workoutScheduleApi } = await import('../../../mobile/src/api/discipline.mjs');
  assert.equal((await ruleApi.list(token)).effective.length, 2);
  assert.deepEqual((await workoutScheduleApi.list(token)).days, []);
  const preview = await draft(token);
  await confirm(token, preview.previewToken);
  const schedule = await workoutScheduleApi.list(token);
  const day = schedule.days.find((item) => item.workoutType === 'strength' && item.date > schedule.today);
  assert.equal((await workoutScheduleApi.eligibility(token, day.id)).code, 'WORKOUT_FUTURE');
  assert.equal((await request(`/workouts/${day.id}/rest`, other, 'POST', { planId: schedule.planId })).status, 404);

  await workoutScheduleApi.rest(token, day.id, { planId: schedule.planId, reason: 'Cần phục hồi' });
  const updated = await workoutScheduleApi.get(token, day.id);
  assert.equal(updated.status, 'REST');
  assert.equal(updated.scheduleChange.reason, 'Cần phục hồi');
  assert.equal(updated.checkIn.allowed, false);
  assert.equal(updated.canReschedule, false);
  assert.deepEqual(updated.exercises, []);
  assert.equal((await workoutScheduleApi.list(token)).days.filter((item) => item.workoutType === 'strength').length,
    schedule.days.filter((item) => item.workoutType === 'strength').length - 1);
});
