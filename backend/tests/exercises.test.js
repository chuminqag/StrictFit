const assert = require('node:assert/strict');
const { test } = require('node:test');
const { muscleGroups } = require('../src/config/exerciseOptions');
const { exerciseCatalog } = require('../src/seeds/exercises');
const Exercise = require('../src/models/Exercise');
const { normalizeExerciseSearch } = require('../src/utils/exerciseSearch');
const { validateExerciseQuery } = require('../src/validators/exercises');

test('Seed có 53 bài hợp lệ, đủ nhóm và có hướng dẫn song ngữ', async () => {
  assert.equal(exerciseCatalog.length, 53);
  assert.equal(new Set(exerciseCatalog.map(({ slug }) => slug)).size, 53);
  assert.deepEqual([...new Set(exerciseCatalog.map(({ muscleGroup }) => muscleGroup))].sort(), [...muscleGroups].sort());

  for (const group of muscleGroups) {
    assert.ok(exerciseCatalog.some((entry) => entry.muscleGroup === group && entry.equipment.length === 0));
  }

  for (const entry of exerciseCatalog) {
    assert.equal(entry.instructions.length, 3);
    assert.ok(entry.instructions.every(({ vi, en }) => vi.length > 20 && en.length > 20));
    await new Exercise(entry).validate();
  }
});

test('Schema chặn khoảng lặp đảo ngược và Cardio dùng đơn vị rep', async () => {
  const entry = exerciseCatalog.find(({ workoutType }) => workoutType === 'cardio');
  const exercise = new Exercise({
    ...entry,
    prescription: { ...entry.prescription, target: { min: 20, max: 10, unit: 'reps' } },
  });
  await assert.rejects(exercise.validate(), (error) => (
    error.name === 'ValidationError' &&
    Boolean(error.errors['prescription.target.max'] && error.errors['prescription.target.unit'])
  ));
});

test('Chuẩn hóa tên tiếng Việt, dấu câu và tiêu chí phân trang', () => {
  assert.equal(normalizeExerciseSearch('  ĐẨY   Ngực!!  '), 'day nguc');
  assert.equal(normalizeExerciseSearch('Dumbbell Romanian Deadlift'), 'dumbbell romanian deadlift');
  const filter = validateExerciseQuery({ q: 'Đùi sau Đùi', equipment: 'bodyweight', page: '2', limit: '12' });
  assert.deepEqual(filter.q, ['dui', 'sau']);
  assert.equal(filter.equipment, 'bodyweight');
  assert.equal(filter.page, 2);
  assert.equal(filter.limit, 12);
});

test('Validator từ chối bộ lọc không hợp lệ, mảng và limit vượt giới hạn', () => {
  assert.throws(() => validateExerciseQuery({
    q: ['row', 'squat'], muscleGroup: 'unknown', limit: '999', page: 'NaN',
  }), (error) => error.status === 400 && Object.keys(error.fields).length === 4);

  assert.throws(() => validateExerciseQuery({ $where: 'invalid' }), (error) => error.status === 400);
});
