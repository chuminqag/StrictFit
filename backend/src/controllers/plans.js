const { createPlanService } = require('../services/plans');
const { withWorkoutLock } = require('../services/workoutMutationLock');
const { validateExerciseId } = require('../validators/exercises');
const { validatePlanId, validatePreviewBody, validateEditBody, validateHistoryQuery } = require('../validators/plans');

function planController(secret) {
  const service = createPlanService(secret);

  function respond(res, data, status = 200) {
    res.status(status).json({ success: true, data });
  }

  return {
    async generate(req, res) {
      respond(res, await service.generate(req.authUser._id));
    },
    async preview(req, res) {
      respond(res, await service.preview(req.authUser._id, validatePreviewBody(req.body, true)));
    },
    async replacements(req, res) {
      const exerciseId = validateExerciseId(req.params.exerciseId).toLowerCase();
      const planId = req.query.planId === undefined ? null : validatePlanId(req.query.planId);
      respond(res, await service.replacements(req.authUser._id, exerciseId, planId));
    },
    async confirm(req, res) {
      const userId = req.authUser._id;
      respond(res, await withWorkoutLock(userId, () => service.confirm(userId, validatePreviewBody(req.body))), 201);
    },
    async active(req, res) {
      respond(res, await service.active(req.authUser._id));
    },
    async list(req, res) {
      respond(res, await service.list(req.authUser._id, validateHistoryQuery(req.query)));
    },
    async get(req, res) {
      respond(res, await service.get(req.authUser._id, validatePlanId(req.params.id)));
    },
    async update(req, res) {
      const userId = req.authUser._id;
      respond(res, await withWorkoutLock(userId, () => service.update(userId, validatePlanId(req.params.id), validateEditBody(req.body))));
    },
  };
}

module.exports = { planController };
