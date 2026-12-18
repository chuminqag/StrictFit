import { requestData } from './client.mjs';

export const exerciseApi = {
  list: (params, signal) => requestData('GET', '/exercises', { params, signal }),
  get: (id, signal) => requestData('GET', `/exercises/${encodeURIComponent(id)}`, { signal }),
};
