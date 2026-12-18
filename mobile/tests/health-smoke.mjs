import assert from 'node:assert/strict';
import { fetchHealth } from '../src/api/health.mjs';

assert.deepEqual(await fetchHealth(), {
  service: 'strictfit-api',
  status: 'ok',
  database: 'connected',
});

console.log('Client Axios của mobile nhận được phản hồi sẵn sàng từ StrictFit API.');
