const { createWorkoutService } = require('../services/workouts');
const { withWorkoutLock } = require('../services/workoutMutationLock');
const { validateWorkoutId, validateAction, validateCalendarQuery, validateHistoryQuery } = require('../validators/workoutActions');
const { validateStartBody, validateSetBody } = require('../validators/workoutExecution');

function workoutController(secret, clock) {
  const service = createWorkoutService(secret, clock);
  const respond = (res, data) => res.json({ success: true, data });

  async function mutate(req, res, apply) {
    const userId = req.authUser._id;
    const workout = validateWorkoutId(req.params.id);
    const result = await withWorkoutLock(userId, () => apply(userId, workout));
    return respond(res, result);
  }

  const execute = (operation) => (req, res) => mutate(req, res, (userId, workout) =>
    service.execute(userId, workout, operation, operation === 'check-in' ? validateSetBody(req.body) : undefined));

  return {
    async list(req, res) {
      respond(res, await service.list(req.authUser._id, validateCalendarQuery(req.query)));
    },
    async today(req, res) {
      respond(res, await service.today(req.authUser._id));
    },
    async history(req, res) {
      respond(res, await service.history(req.authUser._id, validateHistoryQuery(req.query)));
    },
    async detail(req, res) {
      respond(res, await service.detail(req.authUser._id, validateWorkoutId(req.params.id)));
    },
    async eligibility(req, res) {
      respond(res, await service.eligibility(req.authUser._id, validateWorkoutId(req.params.id)));
    },
    start: (req, res) => mutate(req, res, (userId, workout) => service.start(userId, workout, validateStartBody(req.body))),
    checkIn: execute('check-in'),
    pause: execute('pause'),
    resume: execute('resume'),
    complete: execute('complete'),
    rest: (req, res) => mutate(req, res, (userId, workout) => service.rest(userId, workout, validateAction(req.body, false))),
    reschedule: (req, res) => mutate(req, res, (userId, workout) => service.reschedule(userId, workout, validateAction(req.body, true))),
  };
}

module.exports = { workoutController };
