const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { ApiError } = require('../middleware/errors');

function publicUser(user) {
  return { id: user._id.toString(), fullName: user.fullName, email: user.email };
}

async function saveUser(user) {
  try {
    return await user.save();
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'EMAIL_EXISTS', 'Email này đã được đăng ký.', { email: 'Chọn email khác.' });
    }
    throw error;
  }
}

async function registerAccount({ fullName, email, password }) {
  const passwordHash = await bcrypt.hash(password, 12);
  return saveUser(new User({ fullName, email, passwordHash }));
}

async function loginAccount({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu chưa đúng.');
  }
  return user;
}

async function updateAccount(userId, { fullName, email, currentPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Phiên đăng nhập không còn hợp lệ.');

  if (email !== user.email &&
      (!currentPassword || !(await bcrypt.compare(currentPassword, user.passwordHash)))) {
    throw new ApiError(403, 'PASSWORD_CONFIRMATION', 'Xác nhận mật khẩu hiện tại để đổi email.', {
      currentPassword: 'Nhập đúng mật khẩu hiện tại.',
    });
  }

  user.fullName = fullName;
  user.email = email;
  return saveUser(user);
}

module.exports = { publicUser, registerAccount, loginAccount, updateAccount };
