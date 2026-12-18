const { Router } = require('express');
const { createProgressController } = require('../controllers/progress');

function createProgressRouter(requireAuth, clock) {
  const router = Router();
  const controller = createProgressController(clock);
  router.use(requireAuth);
  router.get('/overview', controller.overview);
  router.get('/weight', controller.weights);
  router.post('/weight', controller.weight);
  return router;
}

module.exports = { createProgressRouter };
