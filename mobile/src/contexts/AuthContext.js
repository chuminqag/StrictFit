import { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { accountApi, profileApi } from '../api/account.mjs';
import { isUnauthorized } from '../api/client.mjs';
import { progressApi } from '../api/progress.mjs';
import { anonymousSession, restoreSession } from '../services/session.mjs';

const AuthContext = createContext(null);
const tokenKey = 'strictfit.session.v1';

const tokenStore = {
  read: () => SecureStore.getItemAsync(tokenKey),
  write: (token) => SecureStore.setItemAsync(tokenKey, token),
  clear: () => SecureStore.deleteItemAsync(tokenKey),
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    restoreSession(tokenStore, controller.signal).then((next) => {
      if (!controller.signal.aborted) setSession(next);
    });
    return () => controller.abort();
  }, [attempt]);

  function retrySession() {
    setSession({ status: 'loading' });
    setAttempt((value) => value + 1);
  }

  async function startSession({ token, user }, isNewAccount) {
    try {
      await tokenStore.write(token);
    } catch {
      throw new Error(isNewAccount
        ? 'Đã tạo tài khoản nhưng chưa lưu được phiên. Hãy đăng nhập lại.'
        : 'Thiết bị chưa lưu được phiên đăng nhập. Thử lại.');
    }

    if (isNewAccount) {
      setSession({ status: 'authenticated', token, user, profile: null });
    } else {
      retrySession();
    }
  }

  async function signIn(values) {
    await startSession(await accountApi.login(values), false);
  }

  async function signUp(values) {
    await startSession(await accountApi.register(values), true);
  }

  async function signOut() {
    await tokenStore.clear();
    setSession(anonymousSession);
  }

  async function updateWithSession(update, field, values) {
    try {
      const result = await update(session.token, values);
      setSession((current) => current.token === session.token ? { ...current, [field]: result } : current);
      return result;
    } catch (error) {
      if (isUnauthorized(error)) retrySession();
      throw error;
    }
  }

  return (
    <AuthContext.Provider value={{
      session,
      retrySession,
      signIn,
      signUp,
      signOut,
      saveProfile: (values) => updateWithSession(profileApi.update, 'profile', values),
      saveWeight: (values) => updateWithSession(progressApi.recordWeight, 'profile', values),
      saveAccount: (values) => updateWithSession(accountApi.update, 'user', values),
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
