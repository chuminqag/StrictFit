const { profileNumbers, profileChoices, equipmentOptions, defaultTimeZone, isTimeZone } = require('../config/profileOptions');
const { validateObject } = require('./validation');

const fields = {};
for (const [field, { label, min, max, integer }] of Object.entries(profileNumbers)) {
  fields[field] = (value) => {
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
      return { error: `${label} phải là ${integer ? 'số nguyên' : 'số'} từ ${min} đến ${max}.` };
    }
    return { value };
  };
}

const choiceLabels = { sex: 'giới tính', goal: 'mục tiêu tập', level: 'trình độ', location: 'địa điểm tập' };
for (const [field, options] of Object.entries(profileChoices)) {
  fields[field] = (value) => options.includes(value)
    ? { value }
    : { error: `Chọn ${choiceLabels[field]} hợp lệ.` };
}

fields.equipment = (value) => {
  if (!Array.isArray(value) || value.length > equipmentOptions.length ||
      value.some((item) => !equipmentOptions.includes(item))) {
    return { error: 'Danh sách thiết bị chưa hợp lệ.' };
  }
  return { value: [...new Set(value)] };
};

fields.timeZone = (value = defaultTimeZone) => {
  const normalized = typeof value === 'string' ? value.trim() : value;
  return isTimeZone(normalized) ? { value: normalized } : { error: 'Nhập múi giờ IANA hợp lệ.' };
};

function validateProfile(body) {
  return validateObject(body, fields);
}

module.exports = { validateProfile };
