const WorkoutPlan = require('../models/WorkoutPlan');
const WorkoutLog = require('../models/WorkoutLog');
const { localDate } = require('../utils/localDates');
const { logStatus } = require('./workoutExecution');

const projection = 'revision cycleId startDate endDate preferences sessions';
const id = (doc) => String(doc._id);
const asPlan = (doc) => ({ ...doc, id: id(doc), cycleId: String(doc.cycleId) });

async function scheduledRange(userId, { start, end }) {
  const [versions, roots] = await Promise.all([
    WorkoutPlan.find({ userId, startDate: { $lte: end }, endDate: { $gte: start } })
      .sort({ revision: -1 }).select(projection).lean(),
    WorkoutPlan.find({ userId, source: 'generated' }).sort({ revision: 1 }).select('createdAt').lean(),
  ]);
  const replacedAt = new Map(roots.slice(0, -1).map((root, index) => [id(root), roots[index + 1].createdAt]));
  const seenCycles = new Set();
  const days = new Map();
  for (const document of versions) {
    const cycleId = String(document.cycleId);
    if (seenCycles.has(cycleId)) continue;
    seenCycles.add(cycleId);
    const plan = asPlan(document);
    const cutoff = replacedAt.get(cycleId);
    const archivedFrom = cutoff ? localDate(plan.preferences.timeZone, cutoff) : null;
    for (const day of plan.sessions) {
      if (day.date < start || day.date > end || (archivedFrom && day.date >= archivedFrom) || days.has(day.date)) continue;
      days.set(day.date, { plan, day, archived: Boolean(cutoff) });
    }
  }
  return days;
}

async function calendarRange(userId, range) {
  const [days, logs] = await Promise.all([
    scheduledRange(userId, range),
    WorkoutLog.find({ userId, date: { $gte: range.start, $lte: range.end } }).lean(),
  ]);
  const orphanIds = new Set(logs.filter((log) =>
    days.get(log.date)?.plan.cycleId !== String(log.cycleId)).map((log) => String(log.planId)));
  const frozen = orphanIds.size
    ? await WorkoutPlan.find({ userId, _id: { $in: [...orphanIds] } }).select(projection).lean()
    : [];
  const byId = new Map(frozen.map((doc) => [id(doc), asPlan(doc)]));

  // Giữ kết quả đã tập khi lịch trong ngày được thay bằng một chu kỳ mới.
  for (const log of logs) {
    const scheduled = days.get(log.date);
    if (scheduled?.plan.cycleId === String(log.cycleId)) {
      days.set(log.date, { ...scheduled, log });
      continue;
    }
    const plan = byId.get(String(log.planId));
    const day = plan?.sessions.find(({ date }) => date === log.date);
    if (day) days.set(log.date, { plan, day, log, archived: true });
  }
  return [...days.entries()].sort(([dateA], [dateB]) => dateA.localeCompare(dateB)).map(([, row]) => row);
}

async function workoutHistory(userId, before, now) {
  const limit = 20;
  const filter = { userId };
  if (before) filter.date = { $lt: before };
  const logs = await WorkoutLog.find(filter).sort({ date: -1 }).limit(limit + 1).lean();
  const visible = logs.slice(0, limit);
  return {
    items: visible.map((log) => ({
      id: `${log.cycleId}.${log.date}`, date: log.date, name: log.name,
      workoutType: log.workoutType, status: logStatus(log, now), paused: Boolean(log.pausedAt),
      completedSets: log.sets.length, totalSets: log.totalSets, completedAt: log.completedAt,
    })),
    nextBefore: logs.length > limit ? visible.at(-1).date : null,
  };
}

module.exports = { scheduledRange, calendarRange, workoutHistory };
