import { requestData } from './client.mjs';

function pathFor(id) {
  return `/plans/${encodeURIComponent(id)}`;
}

export const planApi = {
  active: (token, signal) => requestData('GET', '/plans/active', { token, signal }),
  list: (token, beforeRevision, signal) => requestData('GET', '/plans', {
    token, params: { beforeRevision: beforeRevision ?? undefined }, signal,
  }),
  get: (token, id, signal) => requestData('GET', pathFor(id), { token, signal }),
  generate: (token, signal) => requestData('POST', '/plans/generate', { token, signal }),
  replacements: (token, exerciseId, planId, signal) => requestData('GET', `/plans/replacements/${encodeURIComponent(exerciseId)}`, {
    token, signal, params: { planId: planId ?? undefined },
  }),
  preview: (token, data, signal) => requestData('POST', '/plans/preview', { token, data, signal }),
  confirm: (token, data) => requestData('POST', '/plans', { token, data }),
  update: (token, id, changes) => requestData('PUT', pathFor(id), { token, data: { changes } }),
};
