import { publicApiClient } from './baseClient';
import { getAuthCsrfToken } from './student/auth';

const DEMO_SIGNUP_KEY = 'student.temporaryOnboardingDemo';

export function markTemporaryOnboardingDemo() {
  sessionStorage.setItem(DEMO_SIGNUP_KEY, 'true');
}

export function hasTemporaryOnboardingDemo() {
  return sessionStorage.getItem(DEMO_SIGNUP_KEY) === 'true';
}

export function clearTemporaryOnboardingDemo() {
  sessionStorage.removeItem(DEMO_SIGNUP_KEY);
}

export async function isTemporaryOnboardingDemoAvailable() {
  const { data } = await publicApiClient.get<{ available: boolean }>(
    '/auth/social/demo/registration',
  );
  if (typeof data?.available !== 'boolean') {
    throw new Error('Unable to check demo eligibility. Please try again.');
  }
  return data.available;
}

export async function prepareTemporaryOnboardingDemo() {
  const { headerName, token } = await getAuthCsrfToken();
  const response = await publicApiClient.post(
    '/auth/social/demo/registration',
    undefined,
    { headers: { [headerName]: token } },
  );
  if (response.status !== 200) {
    throw new Error('Unable to confirm demo registration.');
  }
}
