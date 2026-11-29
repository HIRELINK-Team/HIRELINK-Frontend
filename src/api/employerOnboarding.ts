import apiClient from './client';
import type {
  EmployerOnboardingAttemptResponse,
  EmployerOnboardingCompleteResponse,
  EmployerOnboardingRequest,
  EmployerOnboardingStatusResponse,
} from '../types/employerOnboarding';
import type {
  BusinessRegistrationOcrResponse,
  VerifyBusinessRegistrationRequest,
  VerifyBusinessRegistrationResponse,
} from '../types/workplace';

const ONBOARDING_PATH = '/employers/me/onboarding';
const attemptHeaders = (attemptId: string) => ({
  'X-Onboarding-Attempt': attemptId,
});

export async function getEmployerOnboardingStatus() {
  const { data } =
    await apiClient.get<EmployerOnboardingStatusResponse>(ONBOARDING_PATH);
  return data;
}

export async function restartEmployerOnboarding() {
  const { data } = await apiClient.post<EmployerOnboardingAttemptResponse>(
    `${ONBOARDING_PATH}/restart`,
  );
  return data;
}

export async function extractOnboardingBusinessRegistration(
  attemptId: string,
  file: File,
) {
  const form = new FormData();
  form.append('businessRegistrationFile', file);
  const { data } = await apiClient.post<BusinessRegistrationOcrResponse>(
    `${ONBOARDING_PATH}/business-registration/ocr`,
    form,
    { headers: attemptHeaders(attemptId) },
  );
  return data;
}

export async function verifyOnboardingBusinessRegistration(
  attemptId: string,
  request: VerifyBusinessRegistrationRequest,
) {
  const { data } = await apiClient.post<VerifyBusinessRegistrationResponse>(
    `${ONBOARDING_PATH}/business-registration/verify`,
    request,
    { headers: attemptHeaders(attemptId) },
  );
  return data;
}

export async function completeEmployerOnboarding(
  attemptId: string,
  request: EmployerOnboardingRequest,
) {
  const { data } = await apiClient.post<EmployerOnboardingCompleteResponse>(
    ONBOARDING_PATH,
    request,
    { headers: attemptHeaders(attemptId) },
  );
  return data;
}
