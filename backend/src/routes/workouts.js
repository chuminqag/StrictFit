const { Router } = require('express');
const { workoutController } = require('../controllers/workouts');

function createWorkoutRouter(secret, requireAuth, clock) {
  const router = Router();
  const controller = workoutController(secret, clock);
  router.use(requireAuth);
  router.get('/', controller.list);
  router.get('/today', controller.today);
  router.get('/history', controller.history);
  router.get('/:id/eligibility', controller.eligibility);
  router.get('/:id', controller.detail);
  router.post('/:id/start', controller.start);
  router.put('/:id/check-in', controller.checkIn);
  router.post('/:id/pause', controller.pause);
  router.post('/:id/resume', controller.resume);
  router.post('/:id/complete', controller.complete);
  router.post('/:id/rest', controller.rest);
  router.post('/:id/reschedule', controller.reschedule);
  return router;
}

module.exports = { createWorkoutRouter };
