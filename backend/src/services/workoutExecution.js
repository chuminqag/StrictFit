const WorkoutLog = require('../models/WorkoutLog');
const { ApiError } = require('../middleware/errors');
const { localDate } = require('../utils/localDates');
const { supportsWeight } = require('../algorithms/exercisePrescription');

function workoutOrigin(day) {
  return day.scheduleChange?.originDate ?? day.date;
}

function countRequiredSets(day) {
  return day.exercises.reduce((total, item) => total + item.sets, 0);
}

function logStatus(log, now) {
  if (log.status === 'COMPLETED') return 'COMPLETED';
  return log.date < localDate(log.timeZone, now) ? 'MISSED' : 'IN_PROGRESS';
}

function restEnd(log, day) {
  const recent = log.sets.at(-1);
  if (!recent || log.status === 'COMPLETED' || log.sets.length >= log.totalSets) return null;
  const seconds = day.exercises[recent.slot]?.restSeconds ?? 0;
  return seconds > 0 ? new Date(new Date(recent.recordedAt).getTime() + seconds * 1000).toISOString() : null;
}

function executionView(log, day, checkIn, today) {
  if (!log) return null;
  const canContinue = log.status === 'IN_PROGRESS' && checkIn.allowed;
  const canEdit = canContinue && !log.pausedAt;
  return {
    id: String(log._id), startedAt: log.startedAt, completedAt: log.completedAt,
    paused: Boolean(log.pausedAt), completedSets: log.sets.length, totalSets: log.totalSets,
    sets: log.sets.map(({ slot, setNumber, reps, seconds, weightKg, recordedAt }) =>
      ({ slot, setNumber, reps, seconds, weightKg, recordedAt })),
    restEndsAt: log.date === today ? restEnd(log, day) : null,
    canPause: log.status === 'IN_PROGRESS' && log.date === today && !log.pausedAt,
    canResume: canContinue && Boolean(log.pausedAt), canEdit,
    canComplete: canEdit && log.sets.length === log.totalSets,
  };
}

function rejectCheckIn(checkIn) {
  if (!checkIn.allowed) throw new ApiError(422, checkIn.code, checkIn.message);
}

function validateSet(assignment, exercise, input) {
  if (!assignment || input.setNumber > assignment.sets) {
    throw new ApiError(422, 'SET_OUTSIDE_WORKOUT', 'Set này nằm ngoài giáo án đang thực hiện.');
  }
  const timed = assignment.target.unit === 'seconds';
  if (timed ? (input.seconds === null || input.reps !== null) : (input.reps === null || input.seconds !== null)) {
    throw new ApiError(422, 'SET_ACTUAL_REQUIRED', timed ? 'Nhập thời gian thực tế của set.' : 'Nhập số lần thực tế của set.');
  }
  if (input.weightKg !== null && !supportsWeight(exercise)) {
    throw new ApiError(422, 'SET_WEIGHT_UNAVAILABLE', 'Bài này dùng trọng lượng cơ thể hoặc thời lượng. Để trống mức tạ.');
  }
}

function changeSet(log, day, snapshots, input, now) {
  const assignment = day.exercises[input.slot];
  if (!assignment || input.setNumber > assignment.sets) {
    throw new ApiError(422, 'SET_OUTSIDE_WORKOUT', 'Set này nằm ngoài giáo án đang thực hiện.');
  }
  const index = log.sets.findIndex((entry) => entry.slot === input.slot && entry.setNumber === input.setNumber);
  if (!input.checked) {
    if (index < 0) return false;
    log.sets.splice(index, 1);
    return true;
  }
  validateSet(assignment, snapshots.get(assignment.exerciseId), input);
  if (index >= 0) {
    const existing = log.sets[index];
    if (existing.reps === input.reps && existing.seconds === input.seconds && existing.weightKg === input.weightKg) return false;
    throw new ApiError(409, 'SET_ALREADY_CHECKED', 'Set đã được ghi. Bỏ check-in trước khi đổi kết quả.');
  }
  log.sets.push({
    exerciseId: assignment.exerciseId, slot: input.slot, setNumber: input.setNumber,
    reps: input.reps, seconds: input.seconds, weightKg: input.weightKg, recordedAt: now,
  });
  return true;
}

async function saveLog(log) {
  try {
    return await log.save();
  } catch (error) {
    if (error.name === 'VersionError') {
      throw new ApiError(409, 'WORKOUT_CHANGED', 'Tiến độ vừa thay đổi. Hãy tải lại buổi tập.');
    }
    throw error;
  }
}

async function startLog(userId, plan, day, now) {
  try {
    return await WorkoutLog.create({
      userId, planId: plan.id, cycleId: plan.cycleId, date: day.date,
      originDate: workoutOrigin(day), timeZone: plan.preferences.timeZone,
      workoutType: day.workoutType, name: day.name, totalSets: countRequiredSets(day), startedAt: now,
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const existing = await WorkoutLog.findOne({ userId, cycleId: plan.cycleId, originDate: workoutOrigin(day) });
    if (existing?.date === day.date) return existing;
    throw new ApiError(409, 'WORKOUT_DAY_IN_USE', 'Ngày này đã có buổi tập được ghi nhận.');
  }
}

function setAction(log, action, context, input) {
  const { day, plan, today, checkIn, now } = context;
  if (log.status === 'COMPLETED') {
    if (action === 'complete') return false;
    throw new ApiError(409, 'WORKOUT_COMPLETED', 'Buổi tập đã hoàn thành.');
  }

  if (log.date !== today) {
    rejectCheckIn(checkIn);
  }
  if (action === 'pause') {
    if (log.pausedAt) return false;
    log.pausedAt = now;
    return true;
  }

  rejectCheckIn(checkIn);
  if (action === 'resume') {
    if (!log.pausedAt) return false;
    log.pausedAt = null;
    return true;
  }
  if (log.pausedAt) throw new ApiError(422, 'WORKOUT_PAUSED', 'Tiếp tục buổi tập trước khi ghi nhận set hoặc hoàn thành.');
  if (action === 'complete') {
    if (log.sets.length !== log.totalSets) throw new ApiError(422, 'WORKOUT_INCOMPLETE', 'Ghi đủ các set trước khi hoàn thành buổi tập.');
    log.status = 'COMPLETED';
    log.completedAt = now;
    return true;
  }

  const snapshots = new Map(plan.exerciseSnapshots.map((entry) => [entry.exerciseId, entry]));
  return changeSet(log, day, snapshots, input, now);
}

async function ensureUnstartedAssignments(userId, plan, changes) {
  if (!changes.length) return;
  const dates = new Set(changes.map(({ date }) => date));
  const origins = plan.sessions.filter(({ date }) => dates.has(date)).map(workoutOrigin);
  if (origins.length && await WorkoutLog.exists({ userId, cycleId: plan.cycleId, originDate: { $in: origins } })) {
    throw new ApiError(422, 'WORKOUT_STARTED', 'Buổi đã bắt đầu được giữ nguyên để bảo toàn nhật ký từng set.');
  }
}

async function recentWorkoutWeights(userId) {
  const completed = await WorkoutLog.find({ userId, status: 'COMPLETED', 'sets.weightKg': { $gt: 0 } })
    .sort({ date: -1 }).limit(20).select('sets').lean();
  const weights = new Map();
  for (const log of completed) {
    for (const record of [...log.sets].reverse()) {
      const exerciseId = String(record.exerciseId);
      if (record.weightKg > 0 && !weights.has(exerciseId)) weights.set(exerciseId, record.weightKg);
    }
  }
  return weights;
}

module.exports = {
  ensureUnstartedAssignments, recentWorkoutWeights,
  workoutOrigin, countRequiredSets, logStatus, executionView, rejectCheckIn, startLog, saveLog, setAction,
};
