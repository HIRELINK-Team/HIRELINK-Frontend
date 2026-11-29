import {
  clearPendingStudentSocialLogin,
  getSocialAuthResult,
} from './socialAuth';
import type { SocialProvider } from '../types/auth';

const EMPLOYER_SOCIAL_PENDING_KEY = 'employer.socialAuthPending';
const EMPLOYER_SOCIAL_SIGNUP_KEY = 'employer.socialSignup';

export function startEmployerSocialLogin(provider: SocialProvider) {
  clearPendingStudentSocialLogin();
  sessionStorage.removeItem(EMPLOYER_SOCIAL_SIGNUP_KEY);
  sessionStorage.setItem(EMPLOYER_SOCIAL_PENDING_KEY, 'true');
  window.location.assign(`/api/auth/social/${provider}?role=EMPLOYER`);
}

export function startEmployerDemoGoogleLogin() {
  clearPendingStudentSocialLogin();
  sessionStorage.removeItem(EMPLOYER_SOCIAL_SIGNUP_KEY);
  sessionStorage.setItem(EMPLOYER_SOCIAL_PENDING_KEY, 'true');
  window.location.assign('/api/auth/social/demo/employer/google');
}

export function hasPendingEmployerSocialLogin() {
  return sessionStorage.getItem(EMPLOYER_SOCIAL_PENDING_KEY) === 'true';
}

export function clearPendingEmployerSocialLogin() {
  sessionStorage.removeItem(EMPLOYER_SOCIAL_PENDING_KEY);
}

export function markEmployerSocialSignup() {
  sessionStorage.setItem(EMPLOYER_SOCIAL_SIGNUP_KEY, 'true');
}

export function hasEmployerSocialSignup() {
  return sessionStorage.getItem(EMPLOYER_SOCIAL_SIGNUP_KEY) === 'true';
}

export function clearEmployerSocialSignup() {
  sessionStorage.removeItem(EMPLOYER_SOCIAL_SIGNUP_KEY);
}

export { getSocialAuthResult };
