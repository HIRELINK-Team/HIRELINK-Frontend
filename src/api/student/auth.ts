import type {
  CsrfTokenResponse,
  EmailLoginRequest,
  EmailSignupRequest,
  LoginResponse,
  LogoutResponse,
  PhoneVerificationConfirmRequest,
  PhoneVerificationConfirmResponse,
  PhoneVerificationRequest,
  PhoneVerificationResponse,
  RefreshAccessTokenResponse,
  SignupResponse,
} from '../../types/auth';

import {
  clearAccessToken,
  getAuthSessionVersion,
  setRefreshedAccessToken,
} from '../accessToken';
import { apiClient, registerAccessTokenRefreshHandler } from '../client';

let refreshAccessTokenPromise: Promise<RefreshAccessTokenResponse> | null =
  null;
let refreshPromiseSession: number | null = null;

export async function loginStudent(
  requestBody: EmailLoginRequest,
): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>(
    '/auth/login',
    requestBody,
    { withCredentials: true },
  );

  return data;
}

export async function signupStudent(
  requestBody: EmailSignupRequest,
): Promise<SignupResponse> {
  const { data } = await apiClient.post<SignupResponse>(
    '/auth/signup',
    requestBody,
    { withCredentials: true },
  );

  return data;
}

export async function getAuthCsrfToken(): Promise<CsrfTokenResponse> {
  const { data } = await apiClient.get<CsrfTokenResponse>('/auth/csrf', {
    withCredentials: true,
  });

  return data;
}

async function performAccessTokenRefresh(): Promise<RefreshAccessTokenResponse> {
  const sessionVersion = getAuthSessionVersion();
  try {
    const { headerName, token } = await getAuthCsrfToken();
    if (getAuthSessionVersion() !== sessionVersion)
      throw new Error('인증 세션이 변경되었습니다.');
    const { data } = await apiClient.post<RefreshAccessTokenResponse>(
      '/auth/refresh',
      undefined,
      {
        headers: {
          [headerName]: token,
        },
        withCredentials: true,
      },
    );

    setRefreshedAccessToken(data.accessToken, sessionVersion);

    return data;
  } catch (error) {
    if (getAuthSessionVersion() === sessionVersion) clearAccessToken();
    throw error;
  }
}

export function refreshAccessToken(): Promise<RefreshAccessTokenResponse> {
  const session = getAuthSessionVersion();
  if (!refreshAccessTokenPromise || refreshPromiseSession !== session) {
    refreshPromiseSession = session;
    refreshAccessTokenPromise = performAccessTokenRefresh().finally(() => {
      if (refreshPromiseSession === session) {
        refreshAccessTokenPromise = null;
        refreshPromiseSession = null;
      }
    });
  }

  return refreshAccessTokenPromise;
}

registerAccessTokenRefreshHandler(async () => {
  const { accessToken } = await refreshAccessToken();
  return accessToken;
});

export async function logoutStudent(): Promise<LogoutResponse> {
  const sessionVersion = getAuthSessionVersion();
  const { headerName, token } = await getAuthCsrfToken();
  if (getAuthSessionVersion() !== sessionVersion)
    throw new Error('인증 세션이 변경되었습니다.');

  const { data } = await apiClient.post<LogoutResponse>(
    '/auth/logout',
    undefined,
    {
      headers: {
        [headerName]: token,
      },
      withCredentials: true,
    },
  );

  if (getAuthSessionVersion() === sessionVersion) clearAccessToken();

  return data;
}

export async function requestPhoneVerification(
  requestBody: PhoneVerificationRequest,
): Promise<PhoneVerificationResponse> {
  const { data } = await apiClient.post<PhoneVerificationResponse>(
    '/auth/phone-verifications',
    requestBody,
  );

  return data;
}

export async function confirmPhoneVerification(
  requestBody: PhoneVerificationConfirmRequest,
): Promise<PhoneVerificationConfirmResponse> {
  const { data } = await apiClient.post<PhoneVerificationConfirmResponse>(
    '/auth/phone-verifications/verify',
    requestBody,
  );

  return data;
}
