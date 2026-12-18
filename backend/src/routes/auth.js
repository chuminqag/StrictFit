const { Router } = require('express');
const { authController } = require('../controllers/auth');

function createAuthRouter(secret, requireAuth) {
  const router = Router();
  const controller = authController(secret);
  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.get('/me', requireAuth, controller.me);
  router.put('/me', requireAuth, controller.update);
  return router;
}

module.exports = { createAuthRouter };
