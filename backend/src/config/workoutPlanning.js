const cycleWeeks = 4;
const maxExercisesPerSession = 6;
const difficultyRank = { beginner: 0, intermediate: 1, advanced: 2 };

const defaultPlanningPolicy = {
  strengthDays: [1, 2, 3, 4, 5],
  cardioDays: [6, 7],
  minRestDays: 1,
  strengthMin: 1,
  strengthMax: 5,
  cardioMin: 0,
  cardioMax: 2,
  strengthLimits: { beginner: 3, intermediate: 4, advanced: 5 },
};

module.exports = { cycleWeeks, maxExercisesPerSession, difficultyRank, defaultPlanningPolicy };
