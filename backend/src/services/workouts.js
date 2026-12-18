const WorkoutLog = require('../models/WorkoutLog');
const { ApiError } = require('../middleware/errors');
const { defaultTimeZone } = require('../config/profileOptions');
const { localDate } = require('../utils/localDates');
const { createPlanService } = require('./plans');
const { getProfile } = require('./profiles');
const { getRulePolicy } = require('./disciplineRules');
const { canCheckIn, markRecovery, rescheduleWorkout } = require('./workoutSchedule');
const { workoutOrigin, rejectCheckIn, startLog, saveLog, setAction } = require('./workoutExecution');
const { calendarRange, scheduledRange, workoutHistory } = require('./workoutCalendar');
const { workoutData } = require('./workoutViews');

function notFound() {
  return new ApiError(404, 'WORKOUT_NOT_FOUND', 'Không tìm thấy ngày tập trong lịch của bạn.');
}

function requireDay(plan, cycleId, requested) {
  const day = requested.cycleId === cycleId && plan?.sessions.find(({ date }) => date === requested.date);
  if (!day) throw notFound();
  return day;
}

function createWorkoutService(secret, clock = () => new Date()) {
  const plans = createPlanService(secret);

  async function current(userId) {
    const [plan, rules] = await Promise.all([plans.active(userId), getRulePolicy(userId)]);
    const timeZone = plan?.preferences.timeZone ?? (await getProfile(userId))?.timeZone ?? defaultTimeZone;
    const now = clock();
    return { plan, policy: rules.policy, timeZone, now, today: localDate(timeZone, now) };
  }

  async function resolveDay(userId, requested, context, dayLog) {
    const info = context ?? await current(userId);
    const sameActiveCycle = info.plan?.cycleId === requested.cycleId;
    const datedLog = dayLog === undefined ? await WorkoutLog.findOne({ userId, date: requested.date }) : dayLog;
    const log = datedLog && String(datedLog.cycleId) === requested.cycleId ? datedLog : null;

    let plan = info.plan;
    if (log) {
      if (String(log.planId) !== plan?.id) plan = await plans.get(userId, String(log.planId));
    } else if (!sameActiveCycle) {
      const archived = (await scheduledRange(userId, { start: requested.date, end: requested.date })).get(requested.date);
      if (archived?.plan.cycleId !== requested.cycleId) throw notFound();
      plan = await plans.get(userId, archived.plan.id);
    }

    const day = requireDay(plan, plan?.cycleId, requested);
    const today = localDate(plan.preferences.timeZone, info.now);
    return {
      ...info, plan, day, today, log,
      gatePlan: sameActiveCycle ? info.plan : plan,
      archived: !sameActiveCycle, occupied: Boolean(datedLog && !log),
    };
  }

  function details(resolved, log = resolved.log) {
    return workoutData(resolved.plan, resolved.day, { ...resolved, log }, true);
  }

  async function action(userId, requested, { planId, reason, targetDate }, source) {
    const event = { ...requested, reason, targetDate, source };
    const result = await plans.changeSchedule(userId, planId, event, async (plan, cycleId, policy) => {
      const day = requireDay(plan, cycleId, requested);
      const today = localDate(plan.preferences.timeZone, clock());
      if (await WorkoutLog.exists({ userId, cycleId, originDate: workoutOrigin(day) })) {
        throw new ApiError(422, 'WORKOUT_STARTED', 'Tiến độ buổi này đã được lưu. Giữ lịch hiện tại để tiếp tục hoặc xem kết quả.');
      }
      if (targetDate && await WorkoutLog.exists({ userId, date: targetDate })) {
        throw new ApiError(422, 'WORKOUT_DAY_IN_USE', 'Ngày đích đã có buổi tập được ghi nhận.');
      }
      return source === 'recovery'
        ? markRecovery(plan, day, today, reason)
        : rescheduleWorkout(plan, day, targetDate, today, policy, reason);
    });
    return { planId: result.id, cycleId: result.cycleId, revision: result.revision, isActive: result.isActive };
  }

  return {
    async list(userId, range) {
      const info = await current(userId);
      const { plan, now, today, timeZone, policy } = info;
            const result = {
        planId: plan?.id ?? null, cycleId: plan?.cycleId ?? null,
        planStartDate: plan?.startDate ?? null, today, timeZone,
      };
      if (range) {
        const rows = await calendarRange(userId, range);
        const days = rows.map((row) => workoutData(row.plan, row.day, {
          ...row, now, policy, today: localDate(row.plan.preferences.timeZone, now),
        }));
        return { ...result, days };
      }
      if (!plan) return { ...result, days: [] };

      const logs = await WorkoutLog.find({ userId, date: { $gte: plan.startDate, $lte: plan.endDate } }).lean();
      const byDate = new Map(logs.map((log) => [log.date, log]));
      return { ...result, days: plan.sessions.map((day) => {
        const datedLog = byDate.get(day.date);
        const log = String(datedLog?.cycleId) === plan.cycleId ? datedLog : null;
        return workoutData(plan, day, { now, today, policy, log, occupied: Boolean(datedLog && !log) });
      }) };
    },
    async today(userId) {
      const info = await current(userId);
      const log = await WorkoutLog.findOne({ userId, date: info.today });
      const requested = log
        ? { cycleId: String(log.cycleId), date: log.date }
        : info.plan?.sessions.some(({ date }) => date === info.today)
          ? { cycleId: info.plan.cycleId, date: info.today } : null;
      return requested ? details(await resolveDay(userId, requested, info, log)) : null;
    },
    async detail(userId, requested) {
      return details(await resolveDay(userId, requested));
    },
    async eligibility(userId, requested) {
      return details(await resolveDay(userId, requested)).checkIn;
    },
    async history(userId, before) {
      return workoutHistory(userId, before, clock());
    },
    async start(userId, requested, expectedPlanId) {
      const resolved = await resolveDay(userId, requested);
      if (resolved.log) return details(resolved);
      const view = details(resolved);
      rejectCheckIn(view.checkIn);
      if (expectedPlanId && resolved.plan.id !== expectedPlanId) {
        throw new ApiError(409, 'ACTIVE_PLAN_CHANGED', 'Lịch buổi tập vừa thay đổi. Hãy tải lại trước khi bắt đầu.');
      }
      const log = await startLog(userId, resolved.plan, resolved.day, resolved.now);
      return details(resolved, log);
    },
    async execute(userId, requested, operation, input) {
      const resolved = await resolveDay(userId, requested);
      const checkIn = canCheckIn(resolved.day, resolved.gatePlan, resolved.today, resolved.policy);
      if (!resolved.log) {
        rejectCheckIn(details(resolved).checkIn);
        throw new ApiError(422, 'WORKOUT_START_REQUIRED', 'Bắt đầu buổi tập trước khi ghi nhận tiến độ.');
      }
      if (setAction(resolved.log, operation, { ...resolved, checkIn }, input)) await saveLog(resolved.log);
      return details(resolved);
    },
    rest: (userId, requested, body) => action(userId, requested, body, 'recovery'),
    reschedule: (userId, requested, body) => action(userId, requested, body, 'rescheduled'),
  };
}

module.exports = { createWorkoutService };
