const assert = require('node:assert/strict');
const { test } = require('node:test');
const { validateSetBody } = require('../src/validators/workoutExecution');
const { validateCalendarQuery } = require('../src/validators/workoutActions');
const { executionView, setAction, logStatus } = require('../src/services/workoutExecution');

const today = '2026-11-30';
const now = new Date('2026-11-30T05:00:00Z');
const assignment = { exerciseId: 'ex1', sets: 2, target: { unit: 'reps', min: 8, max: 12 }, restSeconds: 60 };
const exercise = { exerciseId: 'ex1', workoutType: 'strength', equipment: ['dumbbells'] };
const day = { date: today, exercises: [assignment] };
const plan = { exerciseSnapshots: [exercise] };
const checkIn = { allowed: true };
const input = validateSetBody({ slot: 0, setNumber: 1, checked: true, reps: 9, weightKg: 6 });
const state = () => ({ status: 'IN_PROGRESS', timeZone: 'Asia/Ho_Chi_Minh', date: today, totalSets: 2, sets: [] });
const context = { day, plan, checkIn, today, now };

test('Set thực tế có kiểu số hợp lệ và thao tác bỏ check-in dùng đúng vị trí', () => {
  assert.throws(() => validateSetBody({ ...input, reps: '9' }), { code: 'VALIDATION_ERROR' });
  assert.throws(() => validateSetBody({ ...input, checked: false }), { code: 'VALIDATION_ERROR' });
  assert.deepEqual(validateSetBody({ slot: 0, setNumber: 1, checked: false }), {
    slot: 0, setNumber: 1, checked: false, reps: null, seconds: null, weightKg: null,
  });
});

test('Đồng hồ nghỉ dựa trên thời điểm ghi và phục hồi đúng sau bỏ check-in', () => {
  const log = state();
  assert.equal(setAction(log, 'check-in', context, input), true);
  assert.equal(executionView(log, day, checkIn, today).restEndsAt, '2026-11-30T05:01:00.000Z');
  assert.equal(setAction(log, 'check-in', context, input), false);
  assert.throws(() => setAction(log, 'check-in', context, { ...input, reps: 10 }), { code: 'SET_ALREADY_CHECKED' });
  assert.equal(setAction(log, 'check-in', context, { ...input, checked: false }), true);
  assert.equal(executionView(log, day, checkIn, today).restEndsAt, null);
});

test('Buổi chưa hoàn thành thành MISSED tại nửa đêm của hồ sơ', () => {
  const log = state();
  assert.equal(logStatus(log, new Date('2026-11-30T16:59:59Z')), 'IN_PROGRESS');
  assert.equal(logStatus(log, new Date('2026-11-30T17:00:00Z')), 'MISSED');
  assert.equal(logStatus({ ...log, status: 'COMPLETED' }, new Date('2026-12-01T05:00:00Z')), 'COMPLETED');
});

test('Khoảng lịch từ chối ngày sai hoặc khoảng tải quá dài', () => {
  assert.equal(validateCalendarQuery({}), null);
  assert.deepEqual(validateCalendarQuery({ start: '2026-11-30', end: '2027-01-03' }), {
    start: '2026-11-30', end: '2027-01-03',
  });
  assert.throws(() => validateCalendarQuery({ start: '2026-02-29', end: '2026-03-01' }), { code: 'VALIDATION_ERROR' });
  assert.throws(() => validateCalendarQuery({ start: '2026-01-01', end: '2026-04-01' }), { code: 'VALIDATION_ERROR' });
});

test('Lịch mobile có đủ hàng tháng và chuyển tuần qua năm mới', async () => {
  const { calendarPeriod, shiftCalendar } = await import('../../mobile/src/utils/calendarDates.mjs');
  assert.equal(calendarPeriod('2026-12-31', 'week').start, '2026-12-28');
  assert.equal(calendarPeriod('2026-12-31', 'week').end, '2027-01-03');
  assert.equal(calendarPeriod('2026-08-11', 'month').days.length, 42);
  assert.equal(calendarPeriod('2027-02-12', 'month').days.length, 28);
  assert.equal(shiftCalendar('2026-12-31', 'month', 1), '2027-01-01');
});
