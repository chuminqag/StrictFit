const { listExercises, getExercise } = require('../services/exercises');
const { validateExerciseQuery, validateExerciseId } = require('../validators/exercises');

async function list(req, res) {
  res.json({ success: true, data: await listExercises(validateExerciseQuery(req.query)) });
}

async function get(req, res) {
  res.json({ success: true, data: await getExercise(validateExerciseId(req.params.id)) });
}

module.exports = { list, get };
