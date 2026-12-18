const { publicUser, registerAccount, loginAccount, updateAccount } = require('../services/accounts');
const { issueToken } = require('../services/tokens');
const { validateRegistration, validateLogin, validateAccount } = require('../validators/auth');

function authController(secret) {
  function sendSession(res, user, status) {
    res.set('Cache-Control', 'no-store');
    res.status(status).json({
      success: true,
      data: { user: publicUser(user), token: issueToken(user._id, secret) },
    });
  }

  return {
    async register(req, res) {
      sendSession(res, await registerAccount(validateRegistration(req.body)), 201);
    },
    async login(req, res) {
      sendSession(res, await loginAccount(validateLogin(req.body)), 200);
    },
    me(req, res) {
      res.json({ success: true, data: publicUser(req.authUser) });
    },
    async update(req, res) {
      const user = await updateAccount(req.authUser._id, validateAccount(req.body));
      res.json({ success: true, data: publicUser(user) });
    },
  };
}

module.exports = { authController };
