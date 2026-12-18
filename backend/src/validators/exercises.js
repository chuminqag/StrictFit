const { muscleGroups, workoutTypes, difficulties, equipmentFilters } = require('../config/exerciseOptions');
const { ApiError } = require('../middleware/errors');
const { normalizeExerciseSearch } = require('../utils/exerciseSearch');
const { validateObject } = require('./validation');

function choice(options) {
  return (value) => value === undefined || options.includes(value)
    ? { value }
    : { error: 'Chọn giá trị hợp lệ.' };
}

function positiveInteger(defaultValue, maximum) {
  return (value) => {
    if (value === undefined) return { value: defaultValue };
    if (typeof value !== 'string' || !/^\d+$/.test(value) || Number(value) < 1 || Number(value) > maximum) {
      return { error: `Nhập số nguyên từ 1 đến ${maximum}.` };
    }
    return { value: Number(value) };
  };
}

function searchTerms(value = '') {
  if (typeof value !== 'string' || value.length > 80) {
    return { error: 'Từ khóa tìm kiếm tối đa 80 ký tự.' };
  }
  const normalized = normalizeExerciseSearch(value);
  return { value: normalized ? [...new Set(normalized.split(' '))] : [] };
}

function validateExerciseQuery(query) {
  return validateObject(query, {
    q: searchTerms,
    muscleGroup: choice(muscleGroups),
    workoutType: choice(workoutTypes),
    equipment: choice(equipmentFilters),
    difficulty: choice(difficulties),
    page: positiveInteger(1, 1000),
    limit: positiveInteger(20, 50),
  });
}

function validateExerciseId(id) {
  if (!/^[a-f\d]{24}$/i.test(id)) {
    throw new ApiError(400, 'INVALID_EXERCISE_ID', 'Mã bài tập chưa hợp lệ.');
  }
  return id;
}

module.exports = { validateExerciseQuery, validateExerciseId };
