const Exercise = require('../models/Exercise');
const { ApiError } = require('../middleware/errors');

function toExercise(exercise) {
  const {
    _id, slug, nameVi, nameEn, muscleGroup, workoutType, equipment,
    difficulty, prescription, estimatedDurationMinutes, instructions,
  } = exercise;

  return {
    id: _id.toString(), slug, nameVi, nameEn, muscleGroup, workoutType, equipment,
    difficulty, prescription, estimatedDurationMinutes, illustrationKey: muscleGroup,
    ...(instructions ? { instructions } : {}),
  };
}

async function listExercises({ q, muscleGroup, workoutType, equipment, difficulty, page, limit }) {
  const filter = {};
  if (muscleGroup) filter.muscleGroup = muscleGroup;
  if (workoutType) filter.workoutType = workoutType;
  if (difficulty) filter.difficulty = difficulty;
  if (equipment) filter.equipment = equipment === 'bodyweight' ? { $size: 0 } : equipment;
  // Validator chỉ đưa chữ ASCII và số vào RegExp. Mỗi từ phải có trong tên chuẩn hóa.
  if (q.length) filter.$and = q.map((term) => ({ searchText: new RegExp(term) }));

  const [exercises, total] = await Promise.all([
    Exercise.find(filter).select('-instructions -searchText')
      .sort({ nameEn: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Exercise.countDocuments(filter),
  ]);

  return {
    items: exercises.map(toExercise), page, limit, total,
    hasMore: page * limit < total,
  };
}

async function getExercise(id) {
  const exercise = await Exercise.findById(id).lean();
  if (!exercise) throw new ApiError(404, 'EXERCISE_NOT_FOUND', 'Không tìm thấy bài tập.');
  return toExercise(exercise);
}

async function readTrainingCatalog() {
  const exercises = await Exercise.find().select('-searchText').sort({ _id: 1 }).lean();
  return exercises.map(toExercise);
}

module.exports = { listExercises, getExercise, readTrainingCatalog };
