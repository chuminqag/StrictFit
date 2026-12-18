const jwt = require('jsonwebtoken');

const tokenOptions = { issuer: 'strictfit-api', audience: 'strictfit-mobile' };

function issueToken(userId, secret) {
  return jwt.sign({}, secret, {
    ...tokenOptions,
    algorithm: 'HS256',
    subject: userId.toString(),
    expiresIn: '7d',
  });
}

function verifyToken(token, secret) {
  const payload = jwt.verify(token, secret, { ...tokenOptions, algorithms: ['HS256'] });
  if (typeof payload.sub !== 'string' || !/^[a-f\d]{24}$/i.test(payload.sub) || !Number.isInteger(payload.exp)) {
    throw new Error('Token thiếu định danh hoặc thời hạn hợp lệ.');
  }
  return payload.sub;
}

module.exports = { issueToken, verifyToken };
