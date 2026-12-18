const { getProgress } = require('../services/progress');
const { getWeightHistory, recordWeight } = require('../services/profiles');
const { profileNumbers } = require('../config/profileOptions');
const { validateObject } = require('../validators/validation');
const { validateHistoryQuery } = require('../validators/workoutActions');

const { min, max } = profileNumbers.currentWeightKg;

function validateWeight(data) {
  return validateObject(data, {
    weightKg: (value) => Number.isFinite(value) && value >= min && value <= max
      ? { value }
      : { error: 'Cân nặng phải nằm trong khoảng ' + min + ' đến ' + max + ' kg.' },
  });
}

function createProgressController(clock = () => new Date()) {
  return {
    async overview(req, res) {
      res.json({ success: true, data: await getProgress(req.authUser._id, clock()) });
    },
    async weights(req, res) {
      res.json({ success: true, data: await getWeightHistory(req.authUser._id, validateHistoryQuery(req.query)) });
    },
    async weight(req, res) {
      const { weightKg } = validateWeight(req.body);
      res.json({ success: true, data: await recordWeight(req.authUser._id, weightKg, clock()) });
    },
  };
}

module.exports = { createProgressController };
