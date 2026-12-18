const { ApiError } = require('../middleware/errors');
const { trainingTypes, weekdays } = require('../services/disciplinePolicy');
const { validateObject } = require('./validation');

function quota(value) {
  return Number.isInteger(value) && value >= 0 && value <= 7
    ? { value } : { error: 'Nhập số nguyên từ 0 đến 7.' };
}

const fields = {
  name(value) {
    const name = typeof value === 'string' ? value.trim() : '';
    return name.length >= 2 && name.length <= 80
      ? { value: name } : { error: 'Tên quy tắc cần từ 2 đến 80 ký tự.' };
  },
  workoutType(value) {
    return trainingTypes.includes(value) ? { value } : { error: 'Chọn Sức mạnh hoặc Cardio.' };
  },
  allowedDays(value) {
    if (!Array.isArray(value) || value.length > weekdays.length ||
        value.some((day) => !weekdays.includes(day)) || new Set(value).size !== value.length) {
      return { error: 'Chọn các ngày từ thứ Hai đến Chủ nhật.' };
    }
    return { value: [...value].sort((a, b) => a - b) };
  },
  minSessionsPerWeek: quota,
  maxSessionsPerWeek: quota,
  isActive(value = true) {
    return typeof value === 'boolean' ? { value } : { error: 'Trạng thái kích hoạt chưa hợp lệ.' };
  },
};

function validateRule(body) {
  const rule = validateObject(body, fields);
  if (rule.minSessionsPerWeek > rule.maxSessionsPerWeek) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Số buổi tối thiểu phải nhỏ hơn hoặc bằng số buổi tối đa.', {
      minSessionsPerWeek: 'Giảm số buổi tối thiểu hoặc tăng số buổi tối đa.',
    });
  }
  return rule;
}

function validateRuleId(id) {
  if (!/^[a-f\d]{24}$/i.test(id)) throw new ApiError(400, 'VALIDATION_ERROR', 'Mã quy tắc không hợp lệ.');
  return id.toLowerCase();
}

module.exports = { validateRule, validateRuleId };
