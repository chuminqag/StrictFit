const { ApiError } = require('../middleware/errors');

function validateObject(body, fields) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Dữ liệu gửi lên phải là đối tượng JSON.');
  }

  const value = {};
  const errors = {};
  for (const [field, parse] of Object.entries(fields)) {
    const result = parse(Object.hasOwn(body, field) ? body[field] : undefined);
    if (result.error) errors[field] = result.error;
    else value[field] = result.value;
  }

  if (Object.keys(errors).length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Kiểm tra lại các trường được đánh dấu.', errors);
  }
  if (Object.keys(body).some((field) => !Object.hasOwn(fields, field))) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Dữ liệu chứa trường không được phép cập nhật.');
  }
  return value;
}

module.exports = { validateObject };
