const assert = require('node:assert/strict');
const { test } = require('node:test');
const { exerciseCatalog } = require('../src/seeds/exercises');
const { generateWorkoutPlan } = require('../src/algorithms/workoutGenerator');
const { defaultPlanningPolicy } = require('../src/config/workoutPlanning');
const { resolvePlanningPolicy, detectRuleConflicts } = require('../src/services/disciplinePolicy');
const { validateWorkoutPlan } = require('../src/services/disciplinePlanning');
const { canCheckIn, validateReschedule, rescheduleOptions, markRecovery, rescheduleWorkout } = require('../src/services/workoutSchedule');
const { weekday } = require('../src/utils/localDates');

const catalog = exerciseCatalog.map((entry, index) => ({ ...entry, id: (index + 1).toString(16).padStart(24, '0') }));
const profile = {
  goal: 'fat_loss', level: 'beginner', location: 'home', equipment: [],
  sessionsPerWeek: 3, minutesPerSession: 45, timeZone: 'Asia/Ho_Chi_Minh',
};
const startDate = '2026-11-30';
const build = (policy = defaultPlanningPolicy) => generateWorkoutPlan(profile, catalog, { startDate, seed: 'discipline', policy });
const rule = (workoutType, allowedDays, minSessionsPerWeek, maxSessionsPerWeek, isActive = true) =>
  ({ workoutType, allowedDays, minSessionsPerWeek, maxSessionsPerWeek, isActive });

test('Giao ngày được phép, giới hạn chặt nhất và quy tắc đang tắt', () => {
  const policy = resolvePlanningPolicy([
    rule('cardio', [3, 6, 7], 1, 3),
    rule('cardio', [6, 7], 0, 2),
    rule('cardio', [1], 1, 1, false),
  ]);
  assert.deepEqual(policy.cardioDays, [6, 7]);
  assert.equal(policy.cardioMin, 1);
  assert.equal(policy.cardioMax, 2);
  assert.deepEqual(policy.strengthDays, [1, 2, 3, 4, 5]);
});

test('Phát hiện giao ngày rỗng, cạnh tranh một ngày và hồ sơ vượt giới hạn', () => {
  assert.throws(() => resolvePlanningPolicy([rule('cardio', [6], 1, 1), rule('cardio', [7], 1, 1)]),
    { code: 'DISCIPLINE_RULE_CONFLICT' });
  assert.throws(() => resolvePlanningPolicy([rule('strength', [3], 1, 1), rule('cardio', [3], 1, 1)]),
    { code: 'DISCIPLINE_RULE_CONFLICT' });
  assert.ok(detectRuleConflicts(defaultPlanningPolicy, { ...profile, sessionsPerWeek: 7 }));
});

test('Generator áp dụng ngày Cardio động và hỗ trợ chu kỳ chỉ Cardio khi quy tắc yêu cầu', () => {
  const policy = resolvePlanningPolicy([rule('cardio', [3], 1, 1)]);
  const plan = build(policy);
  assert.ok(plan.sessions.filter((day) => day.workoutType === 'cardio').every((day) => weekday(day.date) === 3));
  const cardioOnly = build(resolvePlanningPolicy([rule('strength', [], 0, 0), rule('cardio', [2, 4, 6], 3, 3)]));
  assert.equal(cardioOnly.split, 'cardio_only');
  assert.equal(cardioOnly.sessions.filter((day) => day.workoutType === 'cardio').length, 12);
});

test('CanCheckIn phân biệt ngày sắp tới, hôm nay, đã qua và khóa Cardio sai ngày', () => {
  const plan = build();
  const cardio = plan.sessions.find((day) => day.workoutType === 'cardio');
  assert.equal(canCheckIn(cardio, plan, startDate, defaultPlanningPolicy).code, 'WORKOUT_FUTURE');
  assert.equal(canCheckIn(cardio, plan, cardio.date, defaultPlanningPolicy).allowed, true);
  assert.equal(canCheckIn(cardio, plan, '2026-12-07', defaultPlanningPolicy).status, 'MISSED');
  const locked = resolvePlanningPolicy([rule('cardio', [7], 0, 1)]);
  assert.equal(canCheckIn(cardio, plan, cardio.date, locked).code, 'RULE_DAY_BLOCKED');
  const rest = plan.sessions.find((day) => day.workoutType === 'rest');
  assert.equal(canCheckIn(rest, plan, '2027-01-01', defaultPlanningPolicy).status, 'REST');
});

test('Nghỉ phục hồi giữ lý do, hoàn thành điều kiện đếm lịch và khóa check-in', () => {
  const plan = build();
  const first = plan.sessions[0];
  const next = markRecovery(plan, first, startDate, 'Cần phục hồi');
  assert.equal(plan.sessions[0].workoutType, 'strength');
  assert.equal(next.sessions[0].scheduleChange.reason, 'Cần phục hồi');
  assert.doesNotThrow(() => validateWorkoutPlan(next));
  assert.equal(canCheckIn(next.sessions[0], next, '2026-12-07', defaultPlanningPolicy).status, 'REST');
  assert.throws(() => markRecovery(plan, first, '2026-12-01', ''), { code: 'WORKOUT_PAST' });
});

test('Dời lịch giữ nguyên khối lượng, từ chối sai ngày, trùng lịch và sát buổi cùng nhóm', () => {
  const plan = build();
  const cardio = plan.sessions.find((day) => day.workoutType === 'cardio');
  const strength = plan.sessions[0];
  assert.deepEqual(rescheduleOptions(plan, cardio, startDate, defaultPlanningPolicy), ['2026-12-06']);
  assert.throws(() => validateReschedule(plan, cardio, plan.sessions[1], startDate, defaultPlanningPolicy),
    { code: 'RULE_DAY_BLOCKED' });
  assert.throws(() => validateReschedule(plan, cardio, strength, startDate, defaultPlanningPolicy),
    { code: 'RESCHEDULE_SLOT_UNAVAILABLE' });
  assert.throws(() => validateReschedule(plan, strength, plan.sessions[2], startDate, defaultPlanningPolicy),
    { code: 'RESCHEDULE_RECOVERY_CONFLICT' });
  const next = rescheduleWorkout(plan, cardio, '2026-12-06', startDate, defaultPlanningPolicy, '');
  assert.equal(next.sessions[5].scheduleChange.kind, 'rescheduled_from');
  assert.equal(next.sessions[6].scheduleChange.originDate, cardio.date);
  assert.deepEqual(next.sessions[6].exercises, cardio.exercises);
  assert.doesNotThrow(() => validateWorkoutPlan(next));
});
