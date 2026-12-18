const WorkoutPlan = require('../models/WorkoutPlan');
const { defaultTimeZone } = require('../config/profileOptions');
const { addDays, localDate } = require('../utils/localDates');
const { getProfile } = require('./profiles');
const { calendarRange } = require('./workoutCalendar');
const { summarizeProgress } = require('./progressMetrics');

async function getProgress(userId, now) {
  const [profile, activePlan] = await Promise.all([
    getProfile(userId),
    WorkoutPlan.findOne({ userId }).sort({ revision: -1 }).select('cycleId sessions').lean(),
  ]);
  const today = localDate(profile?.timeZone ?? defaultTimeZone, now);
  // Ngày ở múi giờ đã lưu của chu kỳ cũ có thể đi trước ngày hiện tại của hồ sơ.
  const rows = await calendarRange(userId, { start: '0001-01-01', end: addDays(today, 2) });
  return { today, profile, ...summarizeProgress(rows, activePlan, today, now) };
}

module.exports = { getProgress };
