import { useEffect, useState } from 'react';
import {
  getAuthSessionVersion,
  subscribeToAccessTokenChange,
} from '../api/accessToken';
import {
  getDocumentCompletion,
  getStudentBadge,
} from '../api/student/studentDocumentStatus';

type LoadState<T> =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; value: T };

export type StudentMyDocumentStatus = {
  badge: LoadState<boolean>;
  completion: LoadState<number>;
};

export function useStudentMyDocumentStatus(enabled: boolean) {
  const [state, setState] = useState<StudentMyDocumentStatus>({
    badge: { status: 'loading' },
    completion: { status: 'loading' },
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let requestId = 0;
    const load = () => {
      const request = ++requestId;
      const session = getAuthSessionVersion();
      setState({
        badge: { status: 'loading' },
        completion: { status: 'loading' },
      });
      const current = () =>
        active && request === requestId && session === getAuthSessionVersion();
      void getStudentBadge().then(
        (badge) => {
          if (current())
            setState((previous) => ({
              ...previous,
              badge: { status: 'ready', value: badge.active },
            }));
        },
        () => {
          if (current())
            setState((previous) => ({
              ...previous,
              badge: { status: 'error' },
            }));
        },
      );
      void getDocumentCompletion().then(
        (completion) => {
          if (current())
            setState((previous) => ({
              ...previous,
              completion: {
                status: 'ready',
                value: completion.completionPercentage,
              },
            }));
        },
        () => {
          if (current())
            setState((previous) => ({
              ...previous,
              completion: { status: 'error' },
            }));
        },
      );
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') load();
    };
    const unsubscribe = subscribeToAccessTokenChange(load);
    document.addEventListener('visibilitychange', onVisibilityChange);
    queueMicrotask(() => {
      if (active) load();
    });
    return () => {
      active = false;
      requestId += 1;
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [attempt, enabled]);

  return { ...state, retry: () => setAttempt((value) => value + 1) };
}
