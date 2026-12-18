const { canCheckIn, isWorkout, rescheduleOptions } = require('./workoutSchedule');
const { executionView, logStatus } = require('./workoutExecution');

function workoutData(plan, day, { today, now, policy, log, gatePlan = plan, archived = false, occupied = false }, detail = false) {
  let checkIn = canCheckIn(day, gatePlan, today, policy);
  if (archived && !log && checkIn.allowed) {
    checkIn = { ...checkIn, allowed: false, code: 'WORKOUT_ARCHIVED', message: 'Buổi này thuộc giáo án đã lưu trong lịch sử.' };
  }
  if (occupied && !log && checkIn.allowed) {
    checkIn = { ...checkIn, allowed: false, code: 'WORKOUT_DAY_IN_USE', message: 'Ngày này đã có buổi tập được ghi nhận.' };
  }

  const canRest = !archived && !log && isWorkout(day) && day.date >= today;
  const options = canRest ? rescheduleOptions(plan, day, today, policy) : [];
  let status = checkIn.status;
  if (log) status = logStatus(log, now);
  const execution = detail ? executionView(log, day, checkIn, today) : null;
  const canStart = !archived && !log && checkIn.allowed;

  if (log?.status === 'COMPLETED') {
    checkIn = { status, allowed: false, code: 'WORKOUT_COMPLETED', message: 'Bạn đã hoàn thành buổi tập này.' };
  } else if (log?.pausedAt && checkIn.allowed) {
    checkIn = { status, allowed: false, code: 'WORKOUT_PAUSED', message: 'Buổi tập đang tạm dừng.' };
  } else if (log) {
    checkIn = { ...checkIn, status };
  }

  const data = {
    id: `${plan.cycleId}.${day.date}`, date: day.date, week: day.week, workoutType: day.workoutType,
    name: day.name, durationMinutes: day.durationMinutes, primaryMuscleGroups: day.primaryMuscleGroups,
    scheduleChange: day.scheduleChange ?? null, status, checkIn,
    canStart, canRest, canReschedule: options.length > 0,
  };
  if (!detail) return data;
  const snapshots = new Map(plan.exerciseSnapshots.map((exercise) => [exercise.exerciseId, exercise]));
  return {
    ...data, planId: plan.id, execution, rescheduleDates: options,
    exercises: day.exercises.map((assignment) => ({ ...assignment, exercise: snapshots.get(assignment.exerciseId) })),
  };
}

module.exports = { workoutData };
