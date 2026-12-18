const { difficultyRank } = require('../config/workoutPlanning');

const outdoorEquipment = new Set(['dumbbells', 'kettlebell', 'resistance_band', 'pull_up_bar']);
const weightedEquipment = new Set(['dumbbells', 'barbell', 'kettlebell', 'cable_machine', 'exercise_machine']);
const targets = { fat_loss: [10, 15], muscle_gain: [8, 12], maintenance: [8, 12] };

function isExerciseEligible(exercise, preferences) {
  return difficultyRank[exercise.difficulty] <= difficultyRank[preferences.level] &&
    exercise.equipment.every((item) => preferences.equipment.includes(item) &&
      (preferences.location !== 'outdoors' || outdoorEquipment.has(item)));
}

function supportsWeight(exercise) {
  return exercise.workoutType === 'strength' && exercise.equipment.some((item) => weightedEquipment.has(item));
}

function recommendExercise(exercise, preferences, savedWeights = new Map()) {
  const reference = exercise.prescription;
  if (exercise.workoutType === 'cardio') {
    const max = Math.min(reference.target.max, preferences.minutesPerSession * 60);
    return {
      exerciseId: exercise.id, sets: 1, weightKg: null, perSide: false, restSeconds: 0,
      target: { min: Math.min(reference.target.min, max), max, unit: 'seconds' },
    };
  }

  const compact = preferences.minutesPerSession <= 25;
  const baseSets = preferences.level === 'beginner' || compact || preferences.goal === 'fat_loss' ? 2 : 3;
  const [desiredMin, desiredMax] = targets[preferences.goal];
  const min = Math.max(reference.target.min, desiredMin);
  const max = Math.min(reference.target.max, desiredMax);
  const target = reference.target.unit === 'reps' && min < max
    ? { min, max, unit: 'reps' }
    : { ...reference.target };
  const restSeconds = preferences.goal === 'muscle_gain'
    ? Math.max(reference.restSeconds, 75)
    : reference.restSeconds;

  return {
    exerciseId: exercise.id,
    sets: Math.min(reference.sets.max, baseSets),
    target,
    perSide: reference.perSide,
    restSeconds,
    weightKg: supportsWeight(exercise) ? (savedWeights.get(exercise.id) ?? null) : null,
  };
}

function estimateSessionSeconds(workoutType, items) {
  if (workoutType === 'rest') return 0;
  // Dùng đầu trên khoảng mục tiêu, cộng thời gian nghỉ, chuyển bài và khởi động.
  return items.reduce((total, item) => {
    const seconds = item.target.max * (item.target.unit === 'reps' ? 3 : 1);
    const transition = workoutType === 'strength' ? 20 : 0;
    return total + (item.sets * seconds * (item.perSide ? 2 : 1)) +
      ((item.sets - 1) * item.restSeconds) + transition;
  }, workoutType === 'strength' ? 180 : 0);
}

function exerciseSnapshot(exercise) {
  const { id, nameVi, nameEn, muscleGroup, workoutType, difficulty, equipment, instructions } = exercise;
  return { exerciseId: id, nameVi, nameEn, muscleGroup, workoutType, difficulty, equipment, instructions };
}

module.exports = { isExerciseEligible, supportsWeight, recommendExercise, estimateSessionSeconds, exerciseSnapshot };
