import axios from 'axios';

export const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') ?? '';

const client = axios.create({
  baseURL: apiBaseUrl,
  timeout: 6000,
  headers: { Accept: 'application/json' },
});

export async function request(method, url, { data, token, signal, params } = {}) {
  if (!/^https?:\/\/[^/]+/i.test(apiBaseUrl)) {
    throw new Error('Đặt EXPO_PUBLIC_API_URL trong mobile/.env rồi khởi động lại Expo.');
  }

  const response = await client.request({
    method, url, data, signal, params,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return response.data;
}

export async function requestData(method, url, options) {
  const body = await request(method, url, options);
  if (body?.success !== true || !Object.hasOwn(body, 'data')) {
    throw new Error('Địa chỉ API chưa trả phản hồi StrictFit hợp lệ.');
  }
  return body.data;
}

export function isUnauthorized(error) {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export function describeApiError(error) {
  if (!axios.isAxiosError(error)) {
    return { message: error.message || 'Đã xảy ra lỗi. Thử lại.', fields: {} };
  }

  const failure = error.response?.data?.error;
  if (failure?.message) {
    return { message: failure.message, fields: failure.fields ?? {} };
  }

  return {
    message: error.response
      ? `Máy chủ trả về mã ${error.response.status}. Thử lại sau.`
      : 'Chưa kết nối được với StrictFit. Kiểm tra Wi-Fi và backend rồi thử lại.',
    fields: {},
  };
}
