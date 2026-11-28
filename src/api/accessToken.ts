type AuthInvalidatedListener = () => void;

let accessToken: string | null = null;
let sessionVersion = 0;
const authInvalidatedListeners = new Set<AuthInvalidatedListener>();
const tokenChangeListeners = new Set<AuthInvalidatedListener>();

function getAccessToken() {
  return accessToken;
}

function getAuthSessionVersion() {
  return sessionVersion;
}

function setRefreshedAccessToken(
  nextAccessToken: string,
  expectedSessionVersion: number,
) {
  if (sessionVersion !== expectedSessionVersion)
    throw new Error('인증 세션이 변경되었습니다.');
  accessToken = nextAccessToken;
}

function setAccessToken(nextAccessToken: string) {
  sessionVersion += 1;
  accessToken = nextAccessToken;
  tokenChangeListeners.forEach((listener) => listener());
}

function clearAccessToken() {
  sessionVersion += 1;
  accessToken = null;
  tokenChangeListeners.forEach((listener) => listener());
}

function subscribeToAccessTokenChange(listener: AuthInvalidatedListener) {
  tokenChangeListeners.add(listener);
  return () => tokenChangeListeners.delete(listener);
}

function invalidateAuthSession() {
  clearAccessToken();
  authInvalidatedListeners.forEach((listener) => listener());
}

function subscribeToAuthInvalidation(listener: AuthInvalidatedListener) {
  authInvalidatedListeners.add(listener);
  return () => authInvalidatedListeners.delete(listener);
}

export {
  clearAccessToken,
  getAccessToken,
  getAuthSessionVersion,
  invalidateAuthSession,
  setAccessToken,
  setRefreshedAccessToken,
  subscribeToAuthInvalidation,
  subscribeToAccessTokenChange,
};
