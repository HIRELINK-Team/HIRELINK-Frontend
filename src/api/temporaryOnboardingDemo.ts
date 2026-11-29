import { publicApiClient } from './baseClient';
import { getAuthCsrfToken } from './student/auth';

export type TemporaryRegistrationDemoResponse = {
  issueDate: string;
  permitDate: string;
  reportDate: string;
  serialNumber: string;
  stayExpiresOn: string;
  cardVerified: boolean;
  stayDocumentVerified: boolean;
  requiresStayDocument: boolean;
  signupExpiresAt: string;
};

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
  const response =
    await publicApiClient.post<TemporaryRegistrationDemoResponse>(
      '/auth/social/demo/registration',
      undefined,
      { headers: { [headerName]: token } },
    );
  const data = response.data;
  if (
    response.status !== 200 ||
    !data ||
    data.cardVerified !== true ||
    typeof data.stayDocumentVerified !== 'boolean' ||
    typeof data.requiresStayDocument !== 'boolean' ||
    typeof data.serialNumber !== 'string' ||
    !/^\d{11}$/.test(data.serialNumber) ||
    [data.issueDate, data.permitDate, data.reportDate, data.stayExpiresOn].some(
      (date) =>
        typeof date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(Date.parse(date)),
    ) ||
    typeof data.signupExpiresAt !== 'string' ||
    Number.isNaN(Date.parse(data.signupExpiresAt))
  ) {
    throw new Error('Unable to confirm demo registration.');
  }
  return data;
}
