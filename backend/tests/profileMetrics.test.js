const assert = require('node:assert/strict');
const { test } = require('node:test');
const { calculateProfileMetrics } = require('../src/services/profileMetrics');
const { validateProfile } = require('../src/validators/profile');

const profile = {
  age: 30, sex: 'male', heightCm: 175, currentWeightKg: 75, targetWeightKg: 69,
  goal: 'fat_loss', level: 'beginner', location: 'home', sessionsPerWeek: 4,
  minutesPerSession: 45, equipment: ['dumbbells'],
};

test('BMI, Mifflin–St Jeor và TDEE dùng đơn vị kg, cm, kcal/ngày', () => {
  const metrics = calculateProfileMetrics(profile);
  assert.equal(metrics.bmi, 24.5);
  assert.equal(metrics.bmr, 1699);
  assert.equal(metrics.activityFactor, 1.55);
  assert.equal(metrics.tdee, 2633);
  assert.equal(calculateProfileMetrics({ ...profile, sex: 'female' }).bmr, 1533);
});

test('Không cung cấp giới tính vẫn tính BMI, bỏ trống BMR và TDEE', () => {
  const metrics = calculateProfileMetrics({ ...profile, sex: 'unspecified' });
  assert.equal(metrics.bmi, 24.5);
  assert.equal(metrics.bmr, null);
  assert.equal(metrics.tdee, null);
});

test('Khoảng tuần xử lý cân nặng tăng, giảm, bằng nhau và sai số số thập phân', () => {
  const timeline = (targetWeightKg) => calculateProfileMetrics({ ...profile, targetWeightKg }).weightTimeline;
  assert.deepEqual(timeline(69), {
    minWeeks: 12, maxWeeks: 24, rateMinKgPerWeek: 0.25, rateMaxKgPerWeek: 0.5,
  });
  assert.equal(timeline(77).minWeeks, 4);
  assert.equal(timeline(75).maxWeeks, 0);
  assert.equal(timeline(74.5).minWeeks, 1);
});

test('Validator chuẩn hóa thiết bị và mặc định múi giờ của StrictFit', () => {
  const clean = validateProfile({ ...profile, equipment: ['dumbbells', 'dumbbells'] });
  assert.deepEqual(clean.equipment, ['dumbbells']);
  assert.equal(clean.timeZone, 'Asia/Ho_Chi_Minh');
  assert.throws(() => validateProfile({ ...profile, age: 18.5, timeZone: 'Nowhere/Here' }),
    (error) => error.status === 400 && Boolean(error.fields.age && error.fields.timeZone));
});
