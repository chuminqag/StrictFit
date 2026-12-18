import { requestData as dataFrom } from './client.mjs';

export const accountApi = {
  register: (data) => dataFrom('POST', '/auth/register', { data }),
  login: (data) => dataFrom('POST', '/auth/login', { data }),
  me: (token, signal) => dataFrom('GET', '/auth/me', { token, signal }),
  update: (token, data) => dataFrom('PUT', '/auth/me', { token, data }),
};

export const profileApi = {
  get: (token, signal) => dataFrom('GET', '/profile', { token, signal }),
  update: (token, data) => dataFrom('PUT', '/profile', { token, data }),
};
