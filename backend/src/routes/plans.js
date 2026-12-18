const { Router } = require('express');
const { planController } = require('../controllers/plans');

function createPlanRouter(secret, requireAuth) {
  const router = Router();
  const controller = planController(secret);
  router.use(requireAuth);
  router.post('/generate', controller.generate);
  router.post('/preview', controller.preview);
  router.post('/', controller.confirm);
  router.get('/', controller.list);
  router.get('/active', controller.active);
  router.get('/replacements/:exerciseId', controller.replacements);
  router.get('/:id', controller.get);
  router.put('/:id', controller.update);
  return router;
}

module.exports = { createPlanRouter };
