const assert = require('node:assert/strict');
const { test } = require('node:test');
const { exerciseCatalog } = require('../src/seeds/exercises');
const { generateWorkoutPlan } = require('../src/algorithms/workoutGenerator');
const { applyPlanChanges } = require('../src/algorithms/planEdits');
const { estimateSessionSeconds, isExerciseEligible } = require('../src/algorithms/exercisePrescription');
const { validateWorkoutPlan } = require('../src/services/disciplinePlanning');
const { localDate, nextMonday, weekday } = require('../src/utils/localDates');

const catalog = exerciseCatalog.map((item, index) => ({ ...item, id: (index + 1).toString(16).padStart(24, '0') }));
const allEquipment = [...new Set(catalog.flatMap((item) => item.equipment))];
const preferences = {
  level: 'beginner', goal: 'fat_loss', location: 'home', equipment: [],
  sessionsPerWeek: 3, minutesPerSession: 15, timeZone: 'Asia/Ho_Chi_Minh',
};
const startDate = '2026-11-30';
const generate = (options = {}, seed = 'abc', library = catalog) =>
  generateWorkoutPlan({ ...preferences, ...options }, library, { seed, startDate });

test('Múi giờ quyết định ngày địa phương và thứ Hai bắt đầu', () => {
  const moment = new Date('2026-11-29T18:00:00.000Z');
  assert.equal(localDate('UTC', moment), '2026-11-29');
  assert.equal(localDate('Asia/Ho_Chi_Minh', moment), '2026-11-30');
  assert.equal(nextMonday('2026-11-30'), '2026-11-30');
  assert.equal(nextMonday('2026-12-01'), '2026-12-07');
});

test('Tạo 28 ngày, đủ buổi, Cardio cuối tuần, phục hồi và giới hạn 15 phút', () => {
  const draft = generate();
  assert.equal(draft.split, 'full_body');
  assert.equal(draft.sessions.length, 28);
  assert.equal(draft.endDate, '2026-12-27');

  for (let week = 1; week <= 4; week++) {
    const days = draft.sessions.filter((day) => day.week === week);
    assert.equal(days.filter(({ workoutType }) => workoutType === 'strength').length, 2);
    assert.equal(days.filter(({ workoutType }) => workoutType === 'cardio').length, 1);
    assert.equal(days.filter(({ workoutType }) => workoutType === 'rest').length, 4);
  }
  for (const session of draft.sessions) {
    assert.ok(session.durationMinutes <= 15);
    assert.equal(session.durationMinutes, Math.ceil(estimateSessionSeconds(session.workoutType, session.exercises) / 60));
    if (session.workoutType === 'strength') assert.ok(weekday(session.date) <= 5);
    if (session.workoutType === 'cardio') assert.ok(weekday(session.date) >= 6);
  }
  assert.ok(draft.exerciseSnapshots.every((item) => item.equipment.length === 0 && item.difficulty === 'beginner'));
  assert.doesNotThrow(() => validateWorkoutPlan(draft));
});

test('Chọn đủ bốn split và ổn định với cùng mã xem trước', () => {
  const cases = [
    [{ level: 'beginner', goal: 'maintenance', sessionsPerWeek: 3 }, 'full_body'],
    [{ level: 'intermediate', goal: 'muscle_gain', sessionsPerWeek: 3 }, 'push_pull_legs'],
    [{ level: 'intermediate', goal: 'muscle_gain', sessionsPerWeek: 4 }, 'upper_lower'],
    [{ level: 'advanced', goal: 'muscle_gain', sessionsPerWeek: 5 }, 'muscle_group_split'],
  ];
  for (const [input, split] of cases) {
    const first = generate({ ...input, minutesPerSession: 45 });
    assert.equal(first.split, split);
    assert.deepEqual(first, generate({ ...input, minutesPerSession: 45 }));
  }
  assert.notDeepEqual(generate({}, 'first').sessions, generate({}, 'second').sessions);
});

test('Lọc đủ thiết bị, trình độ và điều kiện ngoài trời. Mức tạ cũ dùng đúng bài', () => {
  const input = {
    level: 'advanced', goal: 'muscle_gain', location: 'gym', equipment: allEquipment,
    sessionsPerWeek: 5, minutesPerSession: 45,
  };
  const initial = generate(input);
  const known = initial.exerciseSnapshots.find((exercise) => exercise.equipment.includes('barbell'));
  assert.ok(known);
  assert.ok(!isExerciseEligible(known, { ...input, equipment: ['barbell'] }));
  assert.ok(!isExerciseEligible(known, { ...input, location: 'outdoors' }));
  const savedWeights = new Map([[known.exerciseId, 22.5]]);
  const updated = generateWorkoutPlan({ ...preferences, ...input }, catalog, { seed: 'abc', startDate, savedWeights });
  assert.ok(updated.sessions.flatMap(({ exercises }) => exercises)
    .filter(({ exerciseId }) => exerciseId === known.exerciseId).every(({ weightKg }) => weightKg === 22.5));
});

test('Ràng buộc từ chối tuần không có ngày nghỉ hoặc thiếu bài phù hợp', () => {
  assert.throws(() => generate({ sessionsPerWeek: 7 }), { code: 'PLAN_RULE_CONFLICT' });
  assert.throws(() => generate({}, 'x', []), { code: 'NO_ELIGIBLE_EXERCISES' });
  const invalid = generate();
  const rest = invalid.sessions.find((day) => day.workoutType === 'rest');
  rest.workoutType = 'cardio';
  assert.throws(() => validateWorkoutPlan(invalid), { code: 'PLAN_RULE_CONFLICT' });
});

test('Chỉnh sửa tính lại thời lượng và từ chối quá dài, sai nhóm hoặc ngày đã qua', () => {
  const draft = generate();
  const session = draft.sessions.find((day) => day.workoutType === 'strength');
  const key = { date: session.date, slot: 0 };
  const original = session.exercises[0];
  const adjusted = applyPlanChanges(draft, [{ ...key, sets: 1 }], catalog, startDate);
  assert.equal(adjusted.sessions[0].exercises[0].sets, 1);
  assert.ok(adjusted.sessions[0].durationMinutes <= session.durationMinutes);
  assert.equal(session.exercises[0].sets, original.sets);
  assert.throws(() => applyPlanChanges(draft, [{ ...key, sets: 10, targetMax: 100 }], catalog, startDate),
    { code: 'PLAN_RULE_CONFLICT' });
  const wrongGroup = catalog.find((item) => item.muscleGroup === 'cardio');
  assert.throws(() => applyPlanChanges(draft, [{ ...key, exerciseId: wrongGroup.id }], catalog, startDate),
    { code: 'PLAN_REPLACEMENT_INVALID' });
  assert.throws(() => applyPlanChanges(draft, [{ ...key, sets: 1 }], catalog, '2026-12-01'),
    { code: 'PLAN_EDIT_PAST' });
});
