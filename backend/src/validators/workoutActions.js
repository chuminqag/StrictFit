const { ApiError } = require('../middleware/errors');
const { validatePlanId } = require('./plans');

function invalid(message) {
  throw new ApiError(400, 'VALIDATION_ERROR', message);
}

function calendarDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

function validateWorkoutId(id) {
  const match = /^([a-f\d]{24})\.(\d{4}-\d{2}-\d{2})$/i.exec(id);
  if (!match || !calendarDate(match[2])) invalid('Mã buổi tập không hợp lệ.');
  return { cycleId: match[1].toLowerCase(), date: match[2] };
}

function validateAction(body, moving) {
  const keys = moving ? ['planId', 'reason', 'targetDate'] : ['planId', 'reason'];
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).some((key) => !keys.includes(key))) invalid('Dữ liệu điều chỉnh lịch không hợp lệ.');
  const planId = validatePlanId(body.planId);
  const reason = Object.hasOwn(body, 'reason') ? body.reason : '';
  if (typeof reason !== 'string' || reason.length > 240) invalid('Lý do tối đa 240 ký tự.');
  if (moving && !calendarDate(body.targetDate)) invalid('Ngày dời lịch không hợp lệ.');
  return { planId, reason: reason.trim(), ...(moving ? { targetDate: body.targetDate } : {}) };
}

function validateCalendarQuery(query) {
  if (Object.keys(query).some((key) => !['start', 'end'].includes(key))) invalid('Tham số lịch không hợp lệ.');
  if (query.start === undefined && query.end === undefined) return null;
  if (!calendarDate(query.start) || !calendarDate(query.end) || query.end < query.start ||
      Date.parse(query.end) - Date.parse(query.start) > 61 * 86400000) {
    invalid('Chọn khoảng ngày hợp lệ, tối đa 62 ngày.');
  }
  return { start: query.start, end: query.end };
}

function validateHistoryQuery(query) {
  if (Object.keys(query).some((key) => key !== 'before') ||
      (query.before !== undefined && !calendarDate(query.before))) invalid('Mốc lịch sử không hợp lệ.');
  return query.before ?? null;
}

module.exports = { validateWorkoutId, validateAction, validateCalendarQuery, validateHistoryQuery };
