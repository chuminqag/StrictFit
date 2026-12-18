const { ApiError } = require('../middleware/errors');
const { cycleWeeks, maxExercisesPerSession, defaultPlanningPolicy } = require('../config/workoutPlanning');
const { addDays, weekday } = require('../utils/localDates');
const { limitsFor, trainingTypes } = require('./disciplinePolicy');
const { estimateSessionSeconds, isExerciseEligible, supportsWeight } = require('../algorithms/exercisePrescription');

function groupsOverlap(first, second) {
  return first.some((group) => second.includes(group));
}

function conflict(message) {
  return new ApiError(422, 'PLAN_RULE_CONFLICT', message);
}

function validateWorkoutSchedule(plan, policy = defaultPlanningPolicy) {
  const { sessions, startDate, endDate, preferences } = plan;
  if (sessions.length !== cycleWeeks * 7 || weekday(startDate) !== 1 ||
      endDate !== addDays(startDate, sessions.length - 1)) {
    throw conflict('Giáo án cần đủ bốn tuần, bắt đầu vào thứ Hai.');
  }

  const weeks = Array.from({ length: cycleWeeks }, () => ({
    rest: 0, strength: 0, cardio: 0, excused: { strength: 0, cardio: 0 },
  }));
  let previous;
  for (const [index, session] of sessions.entries()) {
    const { date, week, workoutType, primaryMuscleGroups } = session;
    const weekIndex = Math.floor(index / 7);
    if (date !== addDays(startDate, index) || week !== weekIndex + 1 ||
        !['rest', ...trainingTypes].includes(workoutType)) {
      throw conflict('Giáo án có ngày trùng hoặc ngày nằm ngoài chu kỳ.');
    }
    weeks[weekIndex][workoutType] += 1;
    if (workoutType === 'rest' && session.scheduleChange?.kind === 'recovery') {
      const type = session.scheduleChange.previousWorkoutType;
      if (!trainingTypes.includes(type)) throw conflict('Ngày nghỉ phục hồi thiếu loại buổi đã lên lịch.');
      weeks[weekIndex].excused[type] += 1;
    }
    if (workoutType !== 'rest' && !policy[`${workoutType}Days`].includes(weekday(date))) {
      throw conflict(`Loại buổi tập không hợp lệ cho ngày ${date}.`);
    }
    if (previous?.workoutType === 'strength' && workoutType === 'strength' &&
        groupsOverlap(previous.primaryMuscleGroups, primaryMuscleGroups)) {
      throw conflict(`Nhóm cơ tập sức mạnh vào ${date} cần thêm một ngày phục hồi.`);
    }
    previous = session;
  }

  const limits = limitsFor(policy, preferences.level);
  for (const [index, week] of weeks.entries()) {
    const assignedWithRecovery = week.strength + week.cardio + week.excused.strength + week.excused.cardio;
    if (week.rest < policy.minRestDays || assignedWithRecovery !== preferences.sessionsPerWeek ||
        trainingTypes.some((type) => week[type] > limits[type].max ||
          week[type] + week.excused[type] < limits[type].min)) {
      throw conflict(`Tuần ${index + 1} cần đáp ứng số buổi, giới hạn từng loại tập và ngày nghỉ phục hồi.`);
    }
  }
}

function validateWorkoutPlan(plan, policy = defaultPlanningPolicy) {
  validateWorkoutSchedule(plan, policy);
  const snapshots = new Map(plan.exerciseSnapshots.map((exercise) => [exercise.exerciseId, exercise]));
  for (const session of plan.sessions) {
    const { exercises, workoutType, date, primaryMuscleGroups, durationMinutes } = session;
    const minimum = workoutType === 'rest' ? 0 : 1;
    const maximum = { rest: 0, cardio: 1, strength: maxExercisesPerSession }[workoutType];
    if (exercises.length < minimum || exercises.length > maximum ||
        new Set(exercises.map((item) => item.exerciseId)).size !== exercises.length) {
      throw conflict(`Ngày ${date} có số bài không phù hợp hoặc có bài bị lặp.`);
    }

    const groups = new Set();
    for (const { exerciseId, sets, target, restSeconds, weightKg } of exercises) {
      const exercise = snapshots.get(exerciseId);
      if (!exercise || exercise.workoutType !== workoutType || !isExerciseEligible(exercise, plan.preferences)) {
        throw conflict(`Ngày ${date} có bài không phù hợp loại buổi, thiết bị hoặc trình độ.`);
      }
      groups.add(exercise.muscleGroup);
      const maxTarget = target.unit === 'reps' ? 100 : 3600;
      if (!['reps', 'seconds'].includes(target.unit) || !Number.isInteger(sets) || sets < 1 || sets > 10 ||
          !Number.isInteger(target.min) || !Number.isInteger(target.max) ||
          target.min < 1 || target.max < target.min || target.max > maxTarget ||
          !Number.isInteger(restSeconds) || restSeconds < 0 || restSeconds > 300 ||
          (workoutType === 'cardio' && (sets !== 1 || target.unit !== 'seconds'))) {
        throw conflict(`Ngày ${date} có số hiệp, mục tiêu hoặc thời gian nghỉ chưa hợp lệ.`);
      }
      if (weightKg !== null &&
          (!supportsWeight(exercise) || !Number.isFinite(weightKg) || weightKg < 0 || weightKg > 500)) {
        throw conflict(`Mức tạ của bài ${exercise.nameVi} chưa hợp lệ.`);
      }
    }

    if (primaryMuscleGroups.length !== groups.size || new Set(primaryMuscleGroups).size !== groups.size || primaryMuscleGroups.some((group) => !groups.has(group))) {
      throw conflict(`Nhóm cơ của ngày ${date} không khớp bài tập.`);
    }
    const expected = Math.ceil(estimateSessionSeconds(workoutType, exercises) / 60);
    if (expected !== durationMinutes || expected > plan.preferences.minutesPerSession) {
      throw conflict(`Ngày ${date} dự kiến ${expected} phút, vượt hoặc không khớp giới hạn ${plan.preferences.minutesPerSession} phút mỗi buổi.`);
    }
  }
}

module.exports = { groupsOverlap, validateWorkoutSchedule, validateWorkoutPlan };
