const { listRules, createRule, updateRule, removeRule } = require('../services/disciplineRules');
const { validateRule, validateRuleId } = require('../validators/disciplineRules');
const { withWorkoutLock } = require('../services/workoutMutationLock');

function response(res, data, status = 200) {
  res.status(status).json({ success: true, data });
}

async function list(req, res) {
  response(res, await listRules(req.authUser._id));
}

async function create(req, res) {
  const userId = req.authUser._id;
  response(res, await withWorkoutLock(userId, () => createRule(userId, validateRule(req.body))), 201);
}

async function update(req, res) {
  const userId = req.authUser._id;
  response(res, await withWorkoutLock(userId, () => updateRule(userId, validateRuleId(req.params.id), validateRule(req.body))));
}

async function remove(req, res) {
  const userId = req.authUser._id;
  response(res, await withWorkoutLock(userId, () => removeRule(userId, validateRuleId(req.params.id))));
}

module.exports = { list, create, update, remove };
