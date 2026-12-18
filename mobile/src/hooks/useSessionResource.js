import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { describeApiError, isUnauthorized } from '../api/client.mjs';
import { useAuth } from '../contexts/AuthContext';

export function useSessionResource(load) {
  const { retrySession } = useAuth();
  const [state, setState] = useState({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    load(controller.signal).then((value) => {
      if (!controller.signal.aborted) setState({ status: 'ready', value });
    }).catch((error) => {
      if (controller.signal.aborted) return;
      if (isUnauthorized(error)) retrySession();
      else setState({ status: 'error', message: describeApiError(error).message });
    });
    return () => controller.abort();
  }, [load, attempt, retrySession]));

  return { ...state, retry: () => setAttempt((value) => value + 1) };
}
