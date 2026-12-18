import { accountApi, profileApi } from '../api/account.mjs';
import { describeApiError, isUnauthorized } from '../api/client.mjs';

export const anonymousSession = { status: 'anonymous' };

export async function restoreSession(store, signal) {
  try {
    const token = await store.read();
    if (!token) return anonymousSession;

    const [user, profile] = await Promise.all([
      accountApi.me(token, signal),
      profileApi.get(token, signal),
    ]);
    return { status: 'authenticated', token, user, profile };
  } catch (error) {
    if (signal?.aborted) return anonymousSession;
    if (isUnauthorized(error)) {
      try {
        await store.clear();
        return anonymousSession;
      } catch {
        return {
          status: 'unavailable',
          message: 'Chưa xóa được phiên đã hết hạn. Thử lại.',
        };
      }
    }

    return { status: 'unavailable', message: describeApiError(error).message };
  }
}
