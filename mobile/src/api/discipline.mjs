import { requestData } from './client.mjs';

function workoutPath(id) {
  return `/workouts/${encodeURIComponent(id)}`;
}

export const ruleApi = {
  list: (token, signal) => requestData('GET', '/rules', { token, signal }),
  create: (token, data) => requestData('POST', '/rules', { token, data }),
  update: (token, id, data) => requestData('PUT', `/rules/${encodeURIComponent(id)}`, { token, data }),
  remove: (token, id) => requestData('DELETE', `/rules/${encodeURIComponent(id)}`, { token }),
};

export const workoutScheduleApi = {
  list: (token, signal) => requestData('GET', '/workouts', { token, signal }),
  today: (token, signal) => requestData('GET', '/workouts/today', { token, signal }),
  get: (token, id, signal) => requestData('GET', workoutPath(id), { token, signal }),
  calendar: (token, range, signal) => requestData('GET', '/workouts', { token, params: range, signal }),
  history: (token, before, signal) => requestData('GET', '/workouts/history', { token, params: { before: before ?? undefined }, signal }),
  start: (token, id, planId) => requestData('POST', `${workoutPath(id)}/start`, { token, data: { planId } }),
  checkIn: (token, id, data) => requestData('PUT', `${workoutPath(id)}/check-in`, { token, data }),
  pause: (token, id) => requestData('POST', `${workoutPath(id)}/pause`, { token }),
  resume: (token, id) => requestData('POST', `${workoutPath(id)}/resume`, { token }),
  complete: (token, id) => requestData('POST', `${workoutPath(id)}/complete`, { token }),
  eligibility: (token, id, signal) => requestData('GET', `${workoutPath(id)}/eligibility`, { token, signal }),
  rest: (token, id, data) => requestData('POST', `${workoutPath(id)}/rest`, { token, data }),
  reschedule: (token, id, data) => requestData('POST', `${workoutPath(id)}/reschedule`, { token, data }),
};
