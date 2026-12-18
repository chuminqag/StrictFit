function localDate(timeZone, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function utcDate(date) {
  return new Date(`${date}T00:00:00Z`);
}

function addDays(date, count) {
  const value = utcDate(date);
  value.setUTCDate(value.getUTCDate() + count);
  return value.toISOString().slice(0, 10);
}

function weekday(date) {
  return utcDate(date).getUTCDay() || 7;
}

function nextMonday(date) {
  return addDays(date, (8 - weekday(date)) % 7);
}

module.exports = { localDate, addDays, weekday, nextMonday };
