const { addDays, localDate, weekday } = require('../utils/localDates');
const { isWorkout } = require('./workoutSchedule');

function percentage(numerator, denominator) {
  return denominator ? Math.round(numerator * 100 / denominator) : null;
}

function summarizeProgress(rows, activePlan, today, now) {
  const currentMonday = addDays(today, 1 - weekday(today));
  const weeks = Array.from({ length: 6 }, (_, index) => ({
    start: addDays(currentMonday, (index - 5) * 7), completed: 0,
  }));
  const weekByStart = new Map(weeks.map((week) => [week.start, week]));
  const todayByZone = new Map();
  let completed = 0;
  let missed = 0;
  let completedSets = 0;
  let streak = 0;
  let completedInPlan = 0;

  // Lịch đã gộp buổi dời và lịch sử, mỗi ngày chỉ còn một kết quả.
  for (const { day, plan, log } of rows) {
    if (!isWorkout(day)) continue;
    completedSets += log?.sets.length ?? 0;
    if (!todayByZone.has(plan.preferences.timeZone)) {
      todayByZone.set(plan.preferences.timeZone, localDate(plan.preferences.timeZone, now));
    }
    if (log?.status === 'COMPLETED') {
      completed++;
      streak++;
      if (String(plan.cycleId) === String(activePlan?.cycleId)) completedInPlan++;
      const week = weekByStart.get(addDays(day.date, 1 - weekday(day.date)));
      if (week) week.completed++;
    } else if (day.date < todayByZone.get(plan.preferences.timeZone)) {
      missed++;
      streak = 0;
    }
  }

  const due = completed + missed;
  const planned = activePlan?.sessions.filter(isWorkout).length ?? 0;
  return {
    completed, missed, completedSets, streak, due,
    disciplineScore: percentage(completed, due),
    plan: activePlan ? { completed: completedInPlan, planned, percent: percentage(completedInPlan, planned) } : null,
    weeks,
  };
}

module.exports = { summarizeProgress };
