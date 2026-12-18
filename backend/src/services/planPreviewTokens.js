const jwt = require('jsonwebtoken');
const { ApiError } = require('../middleware/errors');

const options = { issuer: 'strictfit-api', audience: 'strictfit-plan-preview' };

function issuePreviewToken(userId, payload, secret) {
  return jwt.sign(payload, secret, {
    ...options, algorithm: 'HS256', subject: userId.toString(), expiresIn: '30m',
  });
}

function verifyPreviewToken(token, userId, secret) {
  try {
    const payload = jwt.verify(token, secret, { ...options, algorithms: ['HS256'] });
    if (payload.sub !== userId.toString() || !/^[a-f\d]{24}$/.test(payload.draftId) ||
        !Number.isInteger(payload.baseRevision) || typeof payload.digest !== 'string') {
      throw new Error('Invalid preview payload');
    }
    return payload;
  } catch {
    throw new ApiError(409, 'PLAN_PREVIEW_STALE', 'Bản xem trước không còn hợp lệ. Hãy tạo bản xem trước mới.');
  }
}

module.exports = { issuePreviewToken, verifyPreviewToken };
