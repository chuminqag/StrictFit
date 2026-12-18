const { Router } = require('express');
const controller = require('../controllers/profile');

function createProfileRouter(requireAuth) {
  const router = Router();
  router.get('/', requireAuth, controller.get);
  router.put('/', requireAuth, controller.update);
  return router;
}

module.exports = { createProfileRouter };
