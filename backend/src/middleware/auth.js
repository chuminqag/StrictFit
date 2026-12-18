const User = require('../models/User');
const { verifyToken } = require('../services/tokens');
const { ApiError } = require('./errors');

function unauthorized() {
  return new ApiError(401, 'UNAUTHORIZED', 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.');
}

function createRequireAuth(secret) {
  return async (req, res, next) => {
    const match = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') ?? '');
    if (!match) throw unauthorized();

    let userId;
    try {
      userId = verifyToken(match[1], secret);
    } catch {
      throw unauthorized();
    }

    const user = await User.findById(userId).lean();
    if (!user) throw unauthorized();

    res.set('Cache-Control', 'no-store');
    req.authUser = user;
    next();
  };
}

module.exports = { createRequireAuth };
