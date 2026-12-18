const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { createApp } = require('../../src/app');
const User = require('../../src/models/User');
const UserProfile = require('../../src/models/UserProfile');

const secret = randomBytes(32).toString('hex');
const password = randomBytes(12).toString('hex');
const address = (account) => `${account}@example.test`;

const training = {
  age: 22, sex: 'female', heightCm: 163, currentWeightKg: 56, targetWeightKg: 60,
  goal: 'muscle_gain', level: 'beginner', location: 'home', sessionsPerWeek: 3,
  minutesPerSession: 45, equipment: ['dumbbells', 'resistance_band'],
};
let server;
let baseUrl;

before(async () => {
  const uri = process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27018';
  const dbName = `strictfit_test_${randomBytes(8).toString('hex')}`;
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 5000 });
  await Promise.all([User.init(), UserProfile.init()]);
  server = createApp({ jwtSecret: secret }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  if (server?.listening) await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
  await mongoose.disconnect();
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

function register(email, fullName = 'Người dùng kiểm thử') {
  return request('/auth/register', { method: 'POST', data: { email, fullName, password } });
}

async function account(email) {
  const response = await register(email);
  assert.equal(response.status, 201);
  return response.body.data;
}

test('Đăng ký băm mật khẩu, chuẩn hóa email. Đăng nhập dùng mật khẩu gốc', async () => {
  const email = address('registration');
  const { user, token } = await account(` ${email.toUpperCase()} `);
  assert.equal(user.email, email);
  assert.ok(!Object.hasOwn(user, 'passwordHash'));
  assert.equal(typeof token, 'string');
  const defaultDocument = await User.findOne({ email }).lean();
  assert.ok(!Object.hasOwn(defaultDocument, 'passwordHash'));

  const stored = await User.findOne({ email }).select('+passwordHash');
  assert.equal(await bcrypt.compare(password, stored.passwordHash), true);
  assert.ok(stored.passwordHash !== password);

  const loggedIn = await request('/auth/login', { method: 'POST', data: { email, password } });
  assert.equal(loggedIn.status, 200);
  assert.equal(loggedIn.body.data.user.id, user.id);
  assert.ok(!Object.hasOwn(loggedIn.body.data.user, 'passwordHash'));

  const failure = await request('/auth/login', {
    method: 'POST', data: { email, password: 'wrong-password' },
  });
  assert.equal(failure.status, 401);
  assert.equal(failure.body.error.code, 'INVALID_CREDENTIALS');
});

test('Đầu vào sai bị từ chối và hai đăng ký đồng thời chỉ tạo một email', async () => {
  const invalid = await request('/auth/register', {
    method: 'POST',
    data: { email: { $ne: null }, fullName: 'X', password: 'ậ'.repeat(25) },
  });
  assert.equal(invalid.status, 400);
  assert.ok(invalid.body.error.fields.email);
  assert.ok(invalid.body.error.fields.fullName);
  assert.ok(invalid.body.error.fields.password);

  const email = address('duplicate');
  const duplicates = await Promise.all([register(email), register(email.toUpperCase())]);
  assert.deepEqual(duplicates.map(({ status }) => status).sort(), [201, 409]);
  assert.equal(await User.countDocuments({ email }), 1);
});

test('Middleware từ chối JWT thiếu, sai chữ ký, hết hạn và sai đối tượng', async () => {
  const { user, token } = await account(address('jwt'));
  const options = { issuer: 'strictfit-api', audience: 'strictfit-mobile', subject: user.id };
  const badTokens = [
    undefined,
    'invalid-token',
    jwt.sign({}, randomBytes(32), { ...options, expiresIn: '1h' }),
    jwt.sign({}, secret, { ...options, expiresIn: -1 }),
    jwt.sign({}, secret, { ...options, audience: 'another-app', expiresIn: '1h' }),
  ];
  for (const invalidToken of badTokens) {
    const response = await request('/auth/me', { token: invalidToken });
    assert.equal(response.status, 401);
    assert.equal(response.body.error.code, 'UNAUTHORIZED');
  }
  const mine = await request('/auth/me', { token });
  assert.deepEqual(mine.body.data, user);
  assert.equal((await request('/profile')).status, 401);
});

test('Hồ sơ mới rỗng, dữ liệu sai bị từ chối và JWT xác định chủ sở hữu', async () => {
  const alice = await account(address('alice'));
  const bob = await account(address('bob'));

  const empty = await request('/profile', { token: alice.token });
  assert.equal(empty.status, 200);
  assert.equal(empty.body.data, null);

  const invalid = await request('/profile', {
    method: 'PUT', token: alice.token, data: { ...training, sessionsPerWeek: 8, equipment: ['invalid'] },
  });
  assert.equal(invalid.status, 400);
  assert.ok(invalid.body.error.fields.sessionsPerWeek);
  assert.ok(invalid.body.error.fields.equipment);

  const first = await request('/profile', { method: 'PUT', token: alice.token, data: training });
  assert.equal(first.status, 200);
  assert.equal(first.body.data.initialWeightKg, 56);
  assert.equal(first.body.data.metrics.bmi, 21.1);
  assert.equal(first.body.data.timeZone, 'Asia/Ho_Chi_Minh');

  const forged = await request('/profile', {
    method: 'PUT', token: bob.token, data: { ...training, userId: alice.user.id },
  });
  assert.equal(forged.status, 400);
  const other = await request(`/profile?userId=${alice.user.id}`, { token: bob.token });
  assert.equal(other.body.data, null);

  const updated = await request('/profile', {
    method: 'PUT', token: alice.token, data: { ...training, currentWeightKg: 57 },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.initialWeightKg, 56);
  const persisted = await request('/profile', { token: alice.token });
  assert.equal(persisted.body.data.currentWeightKg, 57);
  assert.equal(await UserProfile.countDocuments({ userId: alice.user.id }), 1);

  const concurrent = await Promise.all([58, 59].map((currentWeightKg) => request('/profile', {
    method: 'PUT', token: bob.token, data: { ...training, currentWeightKg },
  })));
  assert.deepEqual(concurrent.map(({ status }) => status), [200, 200]);
  assert.equal(concurrent[0].body.data.initialWeightKg, concurrent[1].body.data.initialWeightKg);
  assert.equal(await UserProfile.countDocuments({ userId: bob.user.id }), 1);
});

test('Đổi tên, xác nhận mật khẩu khi đổi email và giữ định danh tài khoản', async () => {
  const original = address('account');
  const { user, token } = await account(original);
  const fullName = 'Tên hiển thị mới';
  const update = (data) => request('/auth/me', { method: 'PUT', token, data });

  const renamed = await update({ fullName, email: original });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.body.data.fullName, fullName);

  const email = address('updated');
  const forbidden = await update({ fullName, email, currentPassword: 'incorrect-password' });
  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.body.error.code, 'PASSWORD_CONFIRMATION');

  await account(address('occupied'));
  const conflict = await update({ fullName, email: address('occupied'), currentPassword: password });
  assert.equal(conflict.status, 409);

  const updated = await update({ fullName, email, currentPassword: password });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.id, user.id);
  assert.equal(updated.body.data.email, email);

  const oldLogin = await request('/auth/login', { method: 'POST', data: { email: original, password } });
  const newLogin = await request('/auth/login', { method: 'POST', data: { email, password } });
  assert.equal(oldLogin.status, 401);
  assert.equal(newLogin.status, 200);
});

test('Client Axios của mobile khôi phục hồ sơ và xóa token hết hiệu lực', async () => {
  process.env.EXPO_PUBLIC_API_URL = baseUrl;
  const { accountApi, profileApi } = await import('../../../mobile/src/api/account.mjs');
  const { restoreSession } = await import('../../../mobile/src/services/session.mjs');
  const email = address('mobile-session');
  await accountApi.register({ fullName: 'Demo kiểm thử', email, password });
  const { token } = await accountApi.login({ email, password });
  await profileApi.update(token, training);

  let stored = token;
  const store = { read: async () => stored, clear: async () => { stored = null; } };
  const state = await restoreSession(store);
  assert.equal(state.status, 'authenticated');
  assert.equal(state.user.email, email);
  assert.equal(state.profile.targetWeightKg, 60);
  assert.ok(stored === token);

  stored = 'expired-or-invalid';
  assert.equal((await restoreSession(store)).status, 'anonymous');
  assert.equal(stored, null);
});
