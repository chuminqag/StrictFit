const { ApiError } = require('../middleware/errors');
const { addDays, weekday } = require('../utils/localDates');
const { limitsFor } = require('./disciplinePolicy');
const { groupsOverlap } = require('./disciplinePlanning');

function isWorkout(day) {
  return day.workoutType === 'strength' || day.workoutType === 'cardio';
}

function isAllowedDay(day, policy) {
  return policy[`${day.workoutType}Days`].includes(weekday(day.date));
}

function canCheckIn(day, plan, today, policy) {
  const change = day.scheduleChange?.kind;
  if (!isWorkout(day)) {
    if (change === 'rescheduled_from') return {
      status: 'RESCHEDULED', allowed: false, code: 'WORKOUT_MOVED', message: 'Buổi tập đã được chuyển sang ngày khác.',
    };
    return {
      status: 'REST', allowed: false, code: 'REST_DAY',
      message: change === 'recovery' ? 'Bạn đã đánh dấu nghỉ phục hồi.' : 'Đây là ngày nghỉ theo giáo án.',
    };
  }
  if (day.date < today) {
    return { status: 'MISSED', allowed: false, code: 'WORKOUT_PAST', message: 'Ngày tập đã kết thúc theo múi giờ hồ sơ.' };
  }

  const status = change === 'rescheduled_to' ? 'RESCHEDULED' : day.date > today ? 'UPCOMING' : 'PENDING';
  if (!isAllowedDay(day, policy)) {
    return { status, allowed: false, code: 'RULE_DAY_BLOCKED', message: 'Quy tắc hiện tại khóa loại buổi này vào ngày đã chọn.' };
  }
  const limit = limitsFor(policy, plan.preferences.level)[day.workoutType].max;
  const scheduledBefore = plan.sessions.filter((item) =>
    item.week === day.week && item.workoutType === day.workoutType &&
    item.date <= day.date && isAllowedDay(item, policy)).length;
  if (scheduledBefore > limit) {
    return { status, allowed: false, code: 'RULE_WEEK_LIMIT', message: 'Buổi này vượt giới hạn số buổi cùng loại trong tuần.' };
  }
  if (day.date > today) {
    return { status, allowed: false, code: 'WORKOUT_FUTURE', message: 'Chỉ mở check-in trong ngày tập theo múi giờ hồ sơ.' };
  }
  return { status, allowed: true, code: 'CHECK_IN_ALLOWED', message: 'Buổi tập đủ điều kiện check-in hôm nay.' };
}

function actionError(code, message) {
  return new ApiError(422, code, message);
}

function requireTrainingDay(day, today) {
  if (!isWorkout(day)) throw actionError('WORKOUT_REST', 'Chọn một buổi tập đang có trong lịch.');
  if (day.date < today) throw actionError('WORKOUT_PAST', 'Ngày tập đã kết thúc. Lịch sử của ngày này được giữ nguyên.');
}

function validateReschedule(plan, day, target, today, policy) {
  requireTrainingDay(day, today);
  if (!target || target.date < today || day.week !== target.week) {
    throw actionError('RESCHEDULE_OUT_OF_RANGE', 'Chọn ngày còn lại trong cùng tuần để giữ số buổi và thời gian phục hồi.');
  }
  if (target.workoutType !== 'rest' || target.scheduleChange) {
    throw actionError('RESCHEDULE_SLOT_UNAVAILABLE', 'Ngày đích cần là ngày nghỉ còn trống. Các ngày nghỉ phục hồi và ngày đã dời được giữ lại.');
  }
  if (!isAllowedDay({ ...day, date: target.date }, policy)) {
    throw actionError('RULE_DAY_BLOCKED', 'Quy tắc hiện tại khóa loại buổi này vào ngày đã chọn.');
  }
  const limit = limitsFor(policy, plan.preferences.level)[day.workoutType].max;
  const existing = plan.sessions.filter((item) =>
    item.date !== day.date && item.week === day.week && item.workoutType === day.workoutType &&
    isAllowedDay(item, policy)).length;
  if (existing + 1 > limit) {
    throw actionError('RULE_WEEK_LIMIT', 'Ngày đích làm vượt số buổi cùng loại được phép trong tuần.');
  }

  if (day.workoutType === 'strength') {
    const adjacent = [addDays(target.date, -1), addDays(target.date, 1)];
    if (plan.sessions.some((item) =>
      item.date !== day.date && adjacent.includes(item.date) && item.workoutType === 'strength' &&
      groupsOverlap(item.primaryMuscleGroups, day.primaryMuscleGroups))) {
      throw actionError('RESCHEDULE_RECOVERY_CONFLICT', 'Các nhóm cơ chính cần ít nhất một ngày phục hồi giữa hai buổi sức mạnh.');
    }
  }
}

function rescheduleOptions(plan, day, today, policy) {
  if (!isWorkout(day) || day.date < today) return [];
  return plan.sessions.filter((target) => {
    if (target.week !== day.week || target.workoutType !== 'rest') return false;
    try {
      validateReschedule(plan, day, target, today, policy);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) return false;
      throw error;
    }
  }).map((target) => target.date);
}

function restEntry(day, name, scheduleChange) {
  return {
    date: day.date, week: day.week, workoutType: 'rest', name, primaryMuscleGroups: [],
    durationMinutes: 0, exercises: [], scheduleChange,
  };
}

function markRecovery(plan, day, today, reason) {
  requireTrainingDay(day, today);
  const sessions = plan.sessions.map((item) => item.date === day.date ? restEntry(day, 'Nghỉ phục hồi', {
    kind: 'recovery', reason, previousWorkoutType: day.workoutType,
    originDate: day.scheduleChange?.originDate ?? day.date,
  }) : item);
  const used = new Set(sessions.flatMap((item) => item.exercises.map(({ exerciseId }) => exerciseId)));
  return { ...plan, sessions, exerciseSnapshots: plan.exerciseSnapshots.filter((item) => used.has(item.exerciseId)) };
}

function rescheduleWorkout(plan, day, targetDate, today, policy, reason) {
  const target = plan.sessions.find(({ date }) => date === targetDate);
  validateReschedule(plan, day, target, today, policy);
  const common = {
    reason, previousWorkoutType: day.workoutType, originDate: day.scheduleChange?.originDate ?? day.date,
  };
  const moved = {
    ...day, date: target.date, week: target.week,
    scheduleChange: { ...common, kind: 'rescheduled_to', relatedDate: day.date },
  };
  const vacated = restEntry(day, 'Đã chuyển buổi tập', {
    ...common, kind: 'rescheduled_from', relatedDate: target.date,
  });
  return { ...plan, sessions: plan.sessions.map((item) => {
    if (item.date === day.date) return vacated;
    if (item.date === target.date) return moved;
    return item;
  }) };
}

module.exports = { canCheckIn, validateReschedule, rescheduleOptions, markRecovery, rescheduleWorkout, isWorkout };
