function dateValue(date) {
  return new Date(`${date}T00:00:00Z`);
}

function dateKey(value) {
  return value.toISOString().slice(0, 10);
}

export function shiftDays(date, count) {
  const value = dateValue(date);
  value.setUTCDate(value.getUTCDate() + count);
  return dateKey(value);
}

function monday(date) {
  return shiftDays(date, -((dateValue(date).getUTCDay() + 6) % 7));
}

function shiftMonth(date, count) {
  const first = dateValue(`${date.slice(0, 7)}-01`);
  first.setUTCMonth(first.getUTCMonth() + count);
  return dateKey(first);
}

export function shiftCalendar(date, mode, count) {
  return mode === 'month' ? shiftMonth(date, count) : shiftDays(date, count * 7);
}

export function calendarPeriod(anchor, mode) {
  const start = monday(mode === 'month' ? `${anchor.slice(0, 7)}-01` : anchor);
  const end = mode === 'month'
    ? shiftDays(monday(shiftDays(shiftMonth(anchor, 1), -1)), 6)
    : shiftDays(start, 6);
  const days = [];
  for (let date = start; date <= end; date = shiftDays(date, 1)) days.push(date);
  return { start, end, days };
}
