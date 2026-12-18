import { requestData } from './client.mjs';

export const progressApi = {
  overview: (token, signal) => requestData('GET', '/progress/overview', { token, signal }),
  weights: (token, before, signal) => requestData('GET', '/progress/weight', {
    token, signal, params: before ? { before } : undefined,
  }),
  recordWeight: (token, data) => requestData('POST', '/progress/weight', { token, data }),
};
