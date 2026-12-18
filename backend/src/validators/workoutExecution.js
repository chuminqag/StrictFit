const { ApiError } = require('../middleware/errors');
const { maxExercisesPerSession } = require('../config/workoutPlanning');
const { validatePlanId } = require('./plans');

function invalid(message) {
  throw new ApiError(400, 'VALIDATION_ERROR', message);
}

function legalFields(value, allowed) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some((key) => !allowed.includes(key))) {
    invalid('Dữ liệu buổi tập có trường không hợp lệ.');
  }
}

function range(value, min, max, skipNull = false) {
  return (skipNull && value === null) || (Number.isInteger(value) && value >= min && value <= max);
}

function validateStartBody(body = {}) {
  legalFields(body, ['planId']);
  return body.planId === undefined ? null : validatePlanId(body.planId);
}

function validateSetBody(body) {
  legalFields(body, ['slot', 'setNumber', 'checked', 'reps', 'seconds', 'weightKg']);
  const { slot, setNumber, checked, reps = null, seconds = null, weightKg = null } = body;
  if (!range(slot, 0, maxExercisesPerSession - 1) || !range(setNumber, 1, 10) || typeof checked !== 'boolean') {
    invalid('Vị trí bài hoặc thứ tự set không hợp lệ.');
  }
  if (!checked && (reps !== null || seconds !== null || weightKg !== null)) invalid('Bỏ check-in chỉ cần vị trí set.');
  if (!range(reps, 1, 100, true) || !range(seconds, 1, 3600, true) ||
      (weightKg !== null && (!Number.isFinite(weightKg) || weightKg < 0 || weightKg > 500))) {
    invalid('Số lần, thời gian hoặc mức tạ thực tế nằm ngoài giới hạn.');
  }
  return { slot, setNumber, checked, reps, seconds, weightKg };
}

module.exports = { validateStartBody, validateSetBody };
