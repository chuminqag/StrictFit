const { equipmentOptions, profileChoices } = require('./profileOptions');

const muscleGroups = [
  'chest', 'back', 'shoulders', 'biceps', 'triceps',
  'quadriceps', 'hamstrings', 'glutes', 'calves', 'core', 'cardio',
];
const workoutTypes = ['strength', 'cardio'];
const difficulties = profileChoices.level;
const equipmentFilters = ['bodyweight', ...equipmentOptions];

module.exports = { muscleGroups, workoutTypes, difficulties, equipmentFilters };
