const clientErrors = {
  'entity.parse.failed': [400, 'INVALID_JSON', 'Nội dung JSON không hợp lệ.'],
  'entity.too.large': [413, 'PAYLOAD_TOO_LARGE', 'Dữ liệu gửi lên vượt giới hạn.'],
};

class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Máy chủ gặp lỗi. Vui lòng thử lại.';
  if (error instanceof ApiError) {
    ({ status, code, message } = error);
  } else if (Object.hasOwn(clientErrors, error.type)) {
    [status, code, message] = clientErrors[error.type];
  } else {
    console.error('Lỗi nội bộ StrictFit API:', error.name);
  }

  const fields = error instanceof ApiError ? error.fields : undefined;
  res.status(status).json({ success: false, error: { code, message, fields } });
}

module.exports = { ApiError, errorHandler };
