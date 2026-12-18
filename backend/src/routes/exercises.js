const { Router } = require('express');
const controller = require('../controllers/exercises');

function createExerciseRouter() {
  const router = Router();
  router.get('/', controller.list);
  router.get('/:id', controller.get);
  return router;
}

module.exports = { createExerciseRouter };
