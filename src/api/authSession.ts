import { refreshAccessToken } from './auth';
import {
  getAuthSessionVersion,
  invalidateAuthSession,
  setRefreshedAccessToken,
} from './accessToken';

let refreshPromise: Promise<string> | null = null;
let refreshPromiseSession: number | null = null;
let initializationPromise: Promise<boolean> | null = null;

function refreshSessionOnce() {
  const sessionVersion = getAuthSessionVersion();
  if (!refreshPromise || refreshPromiseSession !== sessionVersion) {
    refreshPromiseSession = sessionVersion;
    refreshPromise = refreshAccessToken()
      .then((response) => {
        setRefreshedAccessToken(response.accessToken, sessionVersion);
        return response.accessToken;
      })
      .catch((error: unknown) => {
        if (getAuthSessionVersion() === sessionVersion) invalidateAuthSession();
        throw error;
      })
      .finally(() => {
        if (refreshPromiseSession === sessionVersion) {
          refreshPromise = null;
          refreshPromiseSession = null;
        }
      });
  }

  return refreshPromise;
}

function initializeAuthSession() {
  if (!initializationPromise) {
    initializationPromise = refreshSessionOnce()
      .then(() => true)
      .catch(() => false);
  }

  return initializationPromise;
}

export { initializeAuthSession, refreshSessionOnce };
