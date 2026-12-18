const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const mongoose = require('mongoose');
const { createApp } = require('../../src/app');
const User = require('../../src/models/User');
const UserProfile = require('../../src/models/UserProfile');
const WorkoutPlan = require('../../src/models/WorkoutPlan');
const WorkoutLog = require('../../src/models/WorkoutLog');
const DisciplineRules = require('../../src/models/DisciplineRules');
const { seedExerciseLibrary } = require('../../src/seeds/exercises');
const { addDays } = require('../../src/utils/localDates');
const { supportsWeight } = require('../../src/algorithms/exercisePrescription');

const secret = randomBytes(32).toString('hex');
const password = randomBytes(12).toString('hex');
const training = {
  age: 28, sex: 'male', heightCm: 174, currentWeightKg: 70, targetWeightKg: 68,
  level: 'intermediate', goal: 'fat_loss', location: 'gym', equipment: ['dumbbells'],
  sessionsPerWeek: 3, minutesPerSession: 45,
};
let server;
let url;
let now = new Date();
const localDay = (date) => { now = new Date(`${date}T10:00:00+07:00`); };

before(async () => {
  await mongoose.connect(process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27018', {
    dbName: `strictfit_test_${randomBytes(8).toString('hex')}`, serverSelectionTimeoutMS: 5000,
  });
  await Promise.all([User.init(), UserProfile.init(), WorkoutPlan.init(), DisciplineRules.init(), WorkoutLog.init(), seedExerciseLibrary()]);
  server = createApp({ jwtSecret: secret, workoutClock: () => now }).listen(0, '127.0.0.1');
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
  const result = await request('/auth/register', null, 'POST', {
    fullName: 'Kiểm thử nhật ký tập', email: `${name}@example.test`, password,
  });
  assert.equal(result.status, 201);
  const { token } = result.body.data;
  assert.equal((await request('/profile', token, 'PUT', training)).status, 200);
  return token;
}

async function publish(token) {
  const draft = await request('/plans/generate', token, 'POST');
  assert.equal(draft.status, 200);
  const saved = await request('/plans', token, 'POST', { previewToken: draft.body.data.previewToken });
  assert.equal(saved.status, 201);
  return saved.body.data;
}

async function fixture(name, type = 'strength') {
  const token = await account(name);
  const plan = await publish(token);
  const day = plan.sessions.find((item) => item.workoutType === type);
  const id = `${plan.cycleId}.${day.date}`;
  return { token, plan, day, id, path: `/workouts/${id}` };
}

function payload(entry, slot, setNumber = 1) {
  return {
    slot, setNumber, checked: true,
    ...(entry.target.unit === 'seconds' ? { seconds: entry.target.min } : { reps: entry.target.min }),
    ...(supportsWeight(entry.exercise) ? { weightKg: 7.5 } : {}),
  };
}

test('Buổi tương lai, buổi chưa bắt đầu và tài khoản khác bị chặn', async () => {
  const { token, day, path } = await fixture('gates');
  localDay(addDays(day.date, -1));
  const future = await request(`${path}/start`, token, 'POST');
  assert.equal(future.status, 422);
  assert.equal(future.body.error.code, 'WORKOUT_FUTURE');
  localDay(day.date);
  const notStarted = await request(`${path}/check-in`, token, 'PUT', { slot: 0, setNumber: 1, checked: true, reps: 8 });
  assert.equal(notStarted.status, 422);
  assert.equal(notStarted.body.error.code, 'WORKOUT_START_REQUIRED');
  const other = await account('gates-other');
  assert.equal((await request(`${path}/start`, other, 'POST')).status, 404);
  assert.equal((await request('/workouts/history')).status, 401);
});

test('Bắt đầu và check-in đồng thời chỉ tạo một buổi, một set. Có thể bỏ set', async () => {
  const { token, day, path, plan } = await fixture('concurrent');
  localDay(day.date);
  const starts = await Promise.all([1, 2].map(() => request(`${path}/start`, token, 'POST', { planId: plan.id })));
  assert.deepEqual(starts.map((response) => response.status), [200, 200]);
  assert.equal(starts[0].body.data.execution.id, starts[1].body.data.execution.id);

  const item = starts[0].body.data.exercises[0];
  const values = payload(item, 0);
  const recorded = await Promise.all([1, 2].map(() => request(`${path}/check-in`, token, 'PUT', values)));
  assert.deepEqual(recorded.map((response) => response.body.data.execution.completedSets), [1, 1]);
  assert.ok(recorded[0].body.data.execution.restEndsAt);
  const conflict = await request(`${path}/check-in`, token, 'PUT', { ...values, reps: (values.reps ?? 1) + 1 });
  assert.equal(conflict.status, 409);
  const undo = await request(`${path}/check-in`, token, 'PUT', { slot: 0, setNumber: 1, checked: false });
  assert.equal(undo.body.data.execution.completedSets, 0);
  assert.equal(undo.body.data.execution.restEndsAt, null);
  assert.equal((await WorkoutLog.findById(starts[0].body.data.execution.id)).sets.length, 0);
});

test('Tạm dừng, khôi phục từ MongoDB, chặn chỉnh hoặc dời buổi đã bắt đầu', async () => {
  const { token, day, path, plan, id } = await fixture('pause-resume');
  localDay(day.date);
  process.env.EXPO_PUBLIC_API_URL = url;
  const { workoutScheduleApi } = await import('../../../mobile/src/api/discipline.mjs');
  await workoutScheduleApi.start(token, id, plan.id);
  const started = await workoutScheduleApi.get(token, id);
  await workoutScheduleApi.checkIn(token, id, payload(started.exercises[0], 0));
  await workoutScheduleApi.pause(token, id);
  const restored = await workoutScheduleApi.get(token, id);
  assert.equal(restored.status, 'IN_PROGRESS');
  assert.equal(restored.execution.paused, true);
  assert.equal(restored.execution.completedSets, 1);
  assert.equal(restored.execution.canResume, true);
  const paused = await request(`${path}/check-in`, token, 'PUT', payload(started.exercises[0], 0, 2));
  assert.equal(paused.body.error.code, 'WORKOUT_PAUSED');
  const rest = await request(`${path}/rest`, token, 'POST', { planId: plan.id });
  assert.equal(rest.body.error.code, 'WORKOUT_STARTED');
  const moved = await request(`${path}/reschedule`, token, 'POST', { planId: plan.id, targetDate: addDays(day.date, 1) });
  assert.equal(moved.body.error.code, 'WORKOUT_STARTED');
  const edit = await request(`/plans/${plan.id}`, token, 'PUT', { changes: [{ date: day.date, slot: 0, sets: 1 }] });
  assert.equal(edit.body.error.code, 'WORKOUT_STARTED');
  const next = await workoutScheduleApi.resume(token, id);
  assert.equal(next.execution.paused, false);
  assert.equal(next.execution.completedSets, 1);
});

test('Hoàn thành bắt buộc đủ set. Lịch và lịch sử giữ kết quả sau ngày tập và sau khi đổi chu kỳ', async () => {
  const { token, day, path, id } = await fixture('complete');
  localDay(day.date);
  const started = (await request(`${path}/start`, token, 'POST')).body.data;
  assert.equal((await request(`${path}/complete`, token, 'POST')).body.error.code, 'WORKOUT_INCOMPLETE');
  for (const [slot, assignment] of started.exercises.entries()) {
    for (let number = 1; number <= assignment.sets; number++) {
      assert.equal((await request(`${path}/check-in`, token, 'PUT', payload(assignment, slot, number))).status, 200);
    }
  }
  const complete = await request(`${path}/complete`, token, 'POST');
  assert.equal(complete.body.data.status, 'COMPLETED');
  assert.equal(complete.body.data.execution.completedSets, complete.body.data.execution.totalSets);
  assert.equal((await request(`${path}/check-in`, token, 'PUT', { slot: 0, setNumber: 1, checked: false })).status, 409);
  localDay(addDays(day.date, 1));
  assert.equal((await request(path, token)).body.data.status, 'COMPLETED');
  const newCycle = await publish(token);
  const range = (await request(`/workouts?start=${day.date}&end=${addDays(day.date, 6)}`, token)).body.data;
  assert.equal(range.cycleId, newCycle.cycleId);
  assert.equal(range.days.find((item) => item.date === day.date).id, id);
  assert.equal((await request('/workouts/history', token)).body.data.items[0].status, 'COMPLETED');
  assert.equal((await request(path, token)).body.data.status, 'COMPLETED');
});

test('Dời Cardio giữ ngày gốc, ghi thời lượng và chặn reps sai loại', async () => {
  const { token, plan, day, path } = await fixture('cardio', 'cardio');
  localDay(addDays(day.date, -1));
  const initial = (await request(path, token)).body.data;
  const targetDate = initial.rescheduleDates[0];
  assert.ok(targetDate);
  assert.equal((await request(`${path}/reschedule`, token, 'POST', { planId: plan.id, targetDate })).status, 200);
  localDay(targetDate);
  const target = `/workouts/${plan.cycleId}.${targetDate}`;
  const started = (await request(`${target}/start`, token, 'POST')).body.data;
  assert.equal((await WorkoutLog.findById(started.execution.id)).originDate, day.date);
  const wrong = await request(`${target}/check-in`, token, 'PUT', { slot: 0, setNumber: 1, checked: true, reps: 5 });
  assert.equal(wrong.body.error.code, 'SET_ACTUAL_REQUIRED');
  const right = await request(`${target}/check-in`, token, 'PUT', { slot: 0, setNumber: 1, checked: true, seconds: 300 });
  assert.equal(right.body.data.execution.sets[0].seconds, 300);
  assert.equal((await request(`${target}/complete`, token, 'POST')).body.data.status, 'COMPLETED');
  assert.equal((await request(path, token)).body.data.status, 'RESCHEDULED');
});

test('Qua nửa đêm, buổi dở dang thành MISSED. Ngày nghỉ và tương lai vẫn đúng trạng thái', async () => {
  const { token, day, path } = await fixture('midnight');
  localDay(day.date);
  assert.equal((await request(`${path}/start`, token, 'POST')).status, 200);
  localDay(addDays(day.date, 1));
  const updated = (await request(path, token)).body.data;
  assert.equal(updated.status, 'MISSED');
  assert.equal(updated.execution.canEdit, false);
  const schedule = (await request('/workouts', token)).body.data;
  assert.ok(schedule.days.some((entry) => entry.workoutType === 'rest' && entry.status === 'REST'));
  assert.ok(schedule.days.some((entry) => entry.date > schedule.today && entry.status === 'UPCOMING'));
  assert.equal((await request('/workouts/history', token)).body.data.items[0].status, 'MISSED');
});

test('Seed giữ cùng tài khoản và nhật ký, tạo được buổi demo ở ngày khác', async () => {
  const { createWorkoutDemo } = require('../../src/seeds/workoutDemo');
  const credentials = { email: 'fixed-demo@example.test', password };
  localDay('2026-11-27');
  const demo = await createWorkoutDemo(credentials, now);
  assert.equal(demo.createdPlan, true);
  const login = await request('/auth/login', null, 'POST', credentials);
  assert.equal(login.status, 200);
  const { token, user } = login.body.data;
  const firstWorkout = (await request('/workouts/today', token)).body.data;
  assert.equal(firstWorkout.date, demo.today);
  assert.equal(firstWorkout.canStart, true);

  assert.equal((await createWorkoutDemo(credentials, now)).createdPlan, false);
  assert.equal(await WorkoutPlan.countDocuments({ userId: user.id }), 1);
  const path = '/workouts/' + firstWorkout.id;
  assert.equal((await request(path + '/start', token, 'POST')).status, 200);
  assert.equal((await request(path + '/check-in', token, 'PUT', payload(firstWorkout.exercises[0], 0))).status, 200);
  assert.equal((await createWorkoutDemo(credentials, now)).createdPlan, false);
  assert.equal((await request(path, token)).body.data.execution.completedSets, 1);

  localDay('2026-11-28');
  const next = await createWorkoutDemo(credentials, now);
  assert.equal(next.createdPlan, true);
  const nextWorkout = (await request('/workouts/today', token)).body.data;
  assert.equal(nextWorkout.date, next.today);
  assert.equal(nextWorkout.canStart, true);
  assert.equal(await User.countDocuments({ email: credentials.email }), 1);
  const plans = await WorkoutPlan.find({ userId: user.id }).sort({ revision: 1 });
  assert.equal(plans.length, 2);
  assert.equal(String(plans[1].previousPlanId), String(plans[0]._id));
  const history = (await request('/workouts/history', token)).body.data.items;
  assert.equal(history[0].id, firstWorkout.id);
  assert.equal(history[0].completedSets, 1);
});

test('Seed xếp Cardio hôm nay khi quy tắc riêng khóa sức mạnh và giữ nguyên cả hai quy tắc', async () => {
  const { createWorkoutDemo } = require('../../src/seeds/workoutDemo');
  localDay('2026-12-05');
  const token = await account('demo-weekend-rules');
  for (const [workoutType, allowedDays] of [['strength', [2, 3, 4, 5]], ['cardio', [2, 3, 6, 7]]]) {
    const saved = await request('/rules', token, 'POST', {
      name: 'Demo ' + workoutType, workoutType, allowedDays, minSessionsPerWeek: 1, maxSessionsPerWeek: 2,
    });
    assert.equal(saved.status, 201);
  }
  const before = (await request('/rules', token)).body.data;
  const credentials = { email: 'demo-weekend-rules@example.test', password };
  assert.equal((await createWorkoutDemo(credentials, now)).createdPlan, true);
  const workout = (await request('/workouts/today', token)).body.data;
  assert.equal(workout.workoutType, 'cardio');
  assert.equal(workout.canStart, true);
  assert.equal((await createWorkoutDemo(credentials, now)).createdPlan, false);
  assert.deepEqual((await request('/rules', token)).body.data, before);
});

test('Seed xác thực trước khi dùng tài khoản đã có và giữ hồ sơ hiện tại', async () => {
  const { createWorkoutDemo } = require('../../src/seeds/workoutDemo');
  const email = 'existing-demo@example.test';
  const token = await account('existing-demo');
  const profile = (await request('/profile', token)).body.data;
  await assert.rejects(
    createWorkoutDemo({ email, password: randomBytes(12).toString('hex') }, now),
    { code: 'INVALID_CREDENTIALS' },
  );
  const before = await request('/plans/active', token);
  assert.equal(before.status, 200);
  assert.equal(before.body.data, null);
  assert.equal((await createWorkoutDemo({ email, password }, now)).createdPlan, true);
  assert.deepEqual((await request('/profile', token)).body.data, profile);
});

test('Bắt đầu và nghỉ đồng thời chỉ áp dụng một thay đổi', async () => {
  const { day, plan, token, path } = await fixture('start-race');
  localDay(day.date);
  const [start, rest] = await Promise.all([
    request(`${path}/start`, token, 'POST', { planId: plan.id }),
    request(`${path}/rest`, token, 'POST', { planId: plan.id, reason: 'Kiểm thử' }),
  ]);
  assert.deepEqual([start.status, rest.status].sort(), [200, 422]);
  const current = (await request(path, token)).body.data;
  assert.equal(current.status, start.status === 200 ? 'IN_PROGRESS' : 'REST');
});

test('Tiến độ đọc cả lịch và nhật ký, phân biệt buổi còn mở với buổi đã bỏ lỡ', async () => {
  const { token, day, path, plan } = await fixture('progress-summary');
  localDay(day.date);
  const initial = await request('/progress/overview', token);
  assert.equal(initial.status, 200);
  assert.equal(initial.body.data.due, 0);
  assert.equal(initial.body.data.disciplineScore, null);

  const workout = (await request(path + '/start', token, 'POST')).body.data;
  for (const [slot, entry] of workout.exercises.entries()) {
    for (let number = 1; number <= entry.sets; number++) {
      assert.equal((await request(path + '/check-in', token, 'PUT', payload(entry, slot, number))).status, 200);
    }
  }
  assert.equal((await request(path + '/complete', token, 'POST')).status, 200);

  const recovery = plan.sessions.find((item) =>
    item.date > day.date && item.week === day.week && item.workoutType === 'strength');
  assert.equal((await request('/workouts/' + plan.cycleId + '.' + recovery.date + '/rest', token, 'POST',
    { planId: plan.id, reason: 'Kiểm thử nghỉ phục hồi' })).status, 200);
  const cardio = plan.sessions.find((item) => item.week === day.week && item.workoutType === 'cardio');
  localDay(addDays(cardio.date, 1));

  const current = (await request('/progress/overview', token)).body.data;
  assert.equal(current.completed, 1);
  assert.equal(current.completedSets, workout.execution.totalSets);
  assert.equal(current.missed, 1);
  assert.equal(current.due, 2);
  assert.equal(current.disciplineScore, 50);
  assert.equal(current.streak, 0);
  assert.equal(current.plan.planned, 11);
  assert.equal(current.plan.completed, 1);
  assert.equal(current.weeks.find((week) => week.start === plan.startDate).completed, 1);
  assert.equal((await request('/progress/overview')).status, 401);

  const other = await account('progress-summary-other');
  const own = (await request('/progress/overview', other)).body.data;
  assert.equal(own.completed, 0);
  assert.equal(own.missed, 0);
  assert.equal(own.disciplineScore, null);
  assert.equal(own.plan, null);
});

test('Nhật ký cân nặng lấy ngày hồ sơ, gộp cùng ngày, giữ cân ban đầu và cách ly tài khoản', async () => {
  const token = await account('weight-journal');
  const user = (await request('/auth/me', token)).body.data;
  const userId = new mongoose.Types.ObjectId(user.id);
  await UserProfile.collection.updateOne({ userId }, { $unset: { weightHistory: 1 } });
  assert.deepEqual((await request('/progress/weight', token)).body.data.items, []);

  now = new Date('2027-02-02T17:01:00Z');
  process.env.EXPO_PUBLIC_API_URL = url;
  const { progressApi } = await import('../../../mobile/src/api/progress.mjs');
  assert.equal((await progressApi.recordWeight(token, { weightKg: 71.5 })).initialWeightKg, 70);
  const sameDay = await Promise.all([71, 71.2].map((weightKg) => progressApi.recordWeight(token, { weightKg })));
  assert.deepEqual(sameDay.map((profile) => profile.initialWeightKg), [70, 70]);
  const page = await progressApi.weights(token);
  assert.equal(page.items.length, 1);
  assert.equal(page.items[0].date, '2027-02-03');
  const profile = (await request('/profile', token)).body.data;
  assert.equal(profile.currentWeightKg, page.items[0].weightKg);
  assert.equal((await progressApi.overview(token)).profile.metrics.bmi, profile.metrics.bmi);

  localDay('2027-02-04');
  assert.equal((await progressApi.recordWeight(token, { weightKg: 70.5 })).currentWeightKg, 70.5);
  assert.deepEqual((await progressApi.weights(token, '2027-02-04')).items.map(({ date }) => date), ['2027-02-03']);
  localDay('2027-02-03');
  assert.equal((await progressApi.recordWeight(token, { weightKg: 70.8 })).currentWeightKg, 70.5);
  assert.equal((await progressApi.weights(token, '2027-02-04')).items[0].weightKg, 70.8);
  assert.equal((await request('/progress/weight', token, 'POST', { weightKg: 0 })).status, 400);
  assert.equal((await request('/progress/weight', token, 'POST', { weightKg: 70, userId: user.id })).status, 400);
  assert.equal((await request('/progress/weight?before=2027-02-30', token)).status, 400);

  const other = await account('weight-journal-other');
  assert.ok((await progressApi.weights(other)).items.every((entry) => entry.weightKg === training.currentWeightKg));
  assert.equal((await progressApi.weights(token)).items.length, 2);
});

test('Trang chủ nhận buổi hôm nay, tuần và tiến độ từ API sau khi ghi một set', async () => {
  localDay('2026-12-04');
  const { createWorkoutDemo } = require('../../src/seeds/workoutDemo');
  const credentials = { email: 'phase-eight-home@example.test', password };
  await createWorkoutDemo(credentials, now);
  const login = await request('/auth/login', null, 'POST', credentials);
  assert.equal(login.status, 200);
  const { token } = login.body.data;
  process.env.EXPO_PUBLIC_API_URL = url;
  const { loadHome } = await import('../../../mobile/src/services/home.mjs');
  const pending = await loadHome(token);
  assert.equal(pending.today, '2026-12-04');
  assert.equal(pending.workout.canStart, true);
  assert.equal(pending.week.days.length, 7);
  assert.ok(pending.workouts.some((day) => day.id === pending.workout.id));
  assert.equal(pending.progress.completedSets, 0);
  const path = '/workouts/' + pending.workout.id;
  const started = await request(path + '/start', token, 'POST');
  assert.equal(started.status, 200);
  const checked = await request(path + '/check-in', token, 'PUT', payload(started.body.data.exercises[0], 0));
  assert.equal(checked.status, 200);
  const active = await loadHome(token);
  assert.equal(active.workout.status, 'IN_PROGRESS');
  assert.equal(active.workout.execution.completedSets, 1);
  assert.equal(active.progress.completedSets, 1);
});
