const { validateObject } = require('./validation');

function fullName(input) {
  const value = typeof input === 'string' ? input.trim() : '';
  if (value.length < 2 || value.length > 80) return { error: 'Nhập họ và tên từ 2 đến 80 ký tự.' };
  return { value };
}

function email(input) {
  const value = typeof input === 'string' ? input.trim().toLowerCase() : '';
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return { error: 'Nhập địa chỉ email hợp lệ.' };
  }
  return { value };
}

function password(value) {
  if (typeof value !== 'string' || Buffer.byteLength(value, 'utf8') > 72 || [...value].length < 8) {
    return { error: 'Mật khẩu cần ít nhất 8 ký tự và tối đa 72 byte UTF-8.' };
  }
  return { value };
}

function currentPassword(value) {
  if (value === undefined || value === '') return { value: undefined };
  return password(value);
}

function validateRegistration(body) {
  return validateObject(body, { fullName, email, password });
}

function validateLogin(body) {
  return validateObject(body, { email, password });
}

function validateAccount(body) {
  return validateObject(body, { fullName, email, currentPassword });
}

module.exports = { validateRegistration, validateLogin, validateAccount };
