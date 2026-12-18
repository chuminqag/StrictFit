import axios from 'axios';
import { apiBaseUrl, request } from './client.mjs';

export { apiBaseUrl };

export async function fetchHealth(signal) {
  const { success, data } = (await request('GET', '/health', { signal })) ?? {};
  if (
    success !== true ||
    data?.service !== 'strictfit-api' ||
    data.status !== 'ok' ||
    data.database !== 'connected'
  ) {
    throw new Error('Địa chỉ API không trả về trạng thái StrictFit hợp lệ.');
  }

  return data;
}

export function describeHealthError(error) {
  if (!axios.isAxiosError(error)) {
    return { status: 'error', message: error.message };
  }

  if (
    error.response?.status === 503 &&
    error.response.data?.error?.code === 'DATABASE_UNAVAILABLE'
  ) {
    return {
      status: 'database',
      message: 'API vẫn phản hồi. Kiểm tra MongoDB rồi thử lại.',
    };
  }

  if (error.response) {
    return {
      status: 'error',
      message: `API trả về mã ${error.response.status}. Kiểm tra địa chỉ và thử lại.`,
    };
  }

  return {
    status: 'error',
    message: 'Kiểm tra backend, địa chỉ API và kết nối Wi-Fi của điện thoại.',
  };
}
