import { workoutScheduleApi } from '../api/discipline.mjs';
import { progressApi } from '../api/progress.mjs';
import { calendarPeriod } from '../utils/calendarDates.mjs';

export async function loadHome(token, signal) {
  const [workout, progress] = await Promise.all([
    workoutScheduleApi.today(token, signal), progressApi.overview(token, signal),
  ]);
  const today = workout?.date ?? progress.today;
  const week = calendarPeriod(today, 'week');
  const schedule = await workoutScheduleApi.calendar(token, { start: week.start, end: week.end }, signal);
  return { today, week, workouts: schedule.days, workout, progress };
}
