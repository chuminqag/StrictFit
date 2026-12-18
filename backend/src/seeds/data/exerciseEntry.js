function range([min, max]) {
  return { min, max };
}

function strength(muscleGroup, {
  slug, nameVi, nameEn, steps, equipment = [], difficulty = 'beginner',
  sets = [2, 3], target = [8, 12], unit = 'reps', restSeconds = 60,
  estimatedDurationMinutes = 6, perSide = false,
}) {
  return {
    slug, nameVi, nameEn, muscleGroup, equipment, difficulty, workoutType: 'strength',
    prescription: { sets: range(sets), target: { ...range(target), unit }, restSeconds, perSide },
    estimatedDurationMinutes,
    instructions: steps.map(([vi, en]) => ({ vi, en })),
  };
}

function cardio({ slug, nameVi, nameEn, steps, equipment = [], minutes, difficulty = 'beginner' }) {
  const [min, max] = minutes;
  return {
    slug, nameVi, nameEn, muscleGroup: 'cardio', workoutType: 'cardio', difficulty, equipment,
    prescription: {
      sets: { min: 1, max: 1 },
      target: { min: min * 60, max: max * 60, unit: 'seconds' },
      restSeconds: 0,
      perSide: false,
    },
    estimatedDurationMinutes: Math.ceil((min + max) / 2),
    instructions: steps.map(([vi, en]) => ({ vi, en })),
  };
}

module.exports = { strength, cardio };
