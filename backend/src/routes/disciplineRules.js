const { Router } = require('express');
const controller = require('../controllers/disciplineRules');

function createDisciplineRuleRouter(requireAuth) {
  const router = Router();
  router.use(requireAuth);
  router.get('/', controller.list);
  router.post('/', controller.create);
  router.put('/:id', controller.update);
  router.delete('/:id', controller.remove);
  return router;
}

module.exports = { createDisciplineRuleRouter };
