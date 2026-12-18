const assert = require('node:assert/strict');
const { test } = require('node:test');
const { summarizeProgress } = require('../src/services/progressMetrics');

const timeZone = 'Asia/Ho_Chi_Minh';
const plan = { cycleId: 'active', preferences: { timeZone } };
const day = (date, workoutType = 'strength', scheduleChange) => ({ date, workoutType, scheduleChange });
const completed = { status: 'COMPLETED', sets: [{}, {}] };

test('Điểm kỷ luật loại nghỉ, ngày đã dời và buổi còn mở. Tỷ lệ giáo án dùng cả chu kỳ', () => {
  const now = new Date('2026-12-03T10:00:00+07:00');
  const rows = [
    { plan, day: day('2026-11-28'), log: completed },
    { plan, day: day('2026-11-29') },
    { plan, day: day('2026-11-30', 'rest', { kind: 'recovery' }) },
    { plan, day: day('2026-12-01', 'rest', { kind: 'rescheduled_from' }) },
    { plan, day: day('2026-12-02', 'strength', { kind: 'rescheduled_to' }), log: completed },
    { plan, day: day('2026-12-03'), log: { status: 'IN_PROGRESS', sets: [{}] } },
    { plan, day: day('2026-12-04') },
  ];
  const active = { ...plan, sessions: rows.map((row) => row.day) };
  const result = summarizeProgress(rows, active, '2026-12-03', now);
  assert.equal(result.due, 3);
  assert.equal(result.completed, 2);
  assert.equal(result.completedSets, 5);
  assert.equal(result.missed, 1);
  assert.equal(result.streak, 1);
  assert.equal(result.disciplineScore, 67);
  assert.deepEqual(result.plan, { completed: 2, planned: 5, percent: 40 });
  assert.deepEqual(result.weeks.map((week) => week.completed), [0, 0, 0, 0, 1, 1]);
});

test('Điểm rỗng khi chưa đến hạn. Buổi dở chỉ bỏ lỡ sau nửa đêm của chu kỳ', () => {
  const date = '2026-12-03';
  const rows = [{ plan, day: day(date) }];
  const before = summarizeProgress(rows, null, date, new Date('2026-12-03T16:59:59Z'));
  const after = summarizeProgress(rows, null, '2026-12-04', new Date('2026-12-03T17:00:00Z'));
  assert.equal(before.disciplineScore, null);
  assert.equal(before.due, 0);
  assert.equal(before.plan, null);
  assert.equal(after.disciplineScore, 0);
  assert.equal(after.missed, 1);
});

test('Hồ sơ đổi múi giờ vẫn dùng ngày của chu kỳ cũ và giữ kết quả đã tập', () => {
  const previous = { cycleId: 'archived', preferences: { timeZone: 'America/Los_Angeles' } };
  const rows = [
    { plan: previous, day: day('2026-12-01'), log: completed },
    { plan: previous, day: day('2026-12-02') },
  ];
  const result = summarizeProgress(rows, { ...plan, sessions: [day('2026-12-04')] },
    '2026-12-03', new Date('2026-12-03T01:00:00Z'));
  assert.equal(result.disciplineScore, 100);
  assert.equal(result.due, 1);
  assert.equal(result.completedSets, 2);
  assert.equal(result.plan.completed, 0);
});
