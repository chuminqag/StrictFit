const { ApiError } = require('../middleware/errors');
const { validateWorkoutPlan } = require('../services/disciplinePlanning');
const { isExerciseEligible, recommendExercise, estimateSessionSeconds, exerciseSnapshot } = require('./exercisePrescription');

function applyPlanChanges(base, changes, catalog, today, policy) {
  const plan = structuredClone(base);
  const sessions = new Map(plan.sessions.map((session) => [session.date, session]));
  const snapshots = new Map(plan.exerciseSnapshots.map((exercise) => [exercise.exerciseId, exercise]));
  const available = new Map(catalog.map((exercise) => [exercise.id, exercise]));

  for (const change of changes) {
    const session = sessions.get(change.date);
    const current = session?.exercises[change.slot];
    if (!current) throw new ApiError(422, 'PLAN_EDIT_INVALID', 'Ngày hoặc bài tập cần sửa không có trong giáo án.');
    if (session.date < today) {
      throw new ApiError(422, 'PLAN_EDIT_PAST', `Buổi tập ngày ${session.date} đã qua và được giữ trong lịch sử.`);
    }

    let next = current;
    if (change.exerciseId && change.exerciseId !== current.exerciseId) {
      const original = snapshots.get(current.exerciseId);
      const replacement = available.get(change.exerciseId);
      const currentSnapshot = snapshots.get(change.exerciseId);
      if (!replacement || replacement.muscleGroup !== original.muscleGroup ||
          replacement.workoutType !== original.workoutType || !isExerciseEligible(replacement, plan.preferences) ||
          (currentSnapshot && (currentSnapshot.muscleGroup !== replacement.muscleGroup ||
            currentSnapshot.workoutType !== replacement.workoutType))) {
        throw new ApiError(422, 'PLAN_REPLACEMENT_INVALID', 'Bài thay thế phải cùng nhóm cơ và loại tập, đồng thời phù hợp thiết bị và trình độ.');
      }
      next = recommendExercise(replacement, plan.preferences);
      if (!currentSnapshot) snapshots.set(replacement.id, exerciseSnapshot(replacement));
    }

    session.exercises[change.slot] = {
      ...next,
      sets: change.sets ?? next.sets,
      target: {
        ...next.target,
        min: change.targetMin ?? next.target.min,
        max: change.targetMax ?? next.target.max,
      },
      weightKg: Object.hasOwn(change, 'weightKg') ? change.weightKg : next.weightKg,
    };
  }

  const usedIds = new Set();
  for (const session of plan.sessions) {
    const groups = new Set();
    for (const item of session.exercises) {
      usedIds.add(item.exerciseId);
      groups.add(snapshots.get(item.exerciseId).muscleGroup);
    }
    session.primaryMuscleGroups = [...groups];
    session.durationMinutes = Math.ceil(estimateSessionSeconds(session.workoutType, session.exercises) / 60);
  }
  plan.exerciseSnapshots = [...snapshots.values()].filter((item) => usedIds.has(item.exerciseId));
  validateWorkoutPlan(plan, policy);
  return plan;
}

module.exports = { applyPlanChanges };
