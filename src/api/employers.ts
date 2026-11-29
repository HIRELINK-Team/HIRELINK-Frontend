import apiClient from './client';
import type {
  EmployerWithdrawalRequest,
  EmployerWithdrawalResponse,
} from '../types/employerAccount';
import type {
  CreateEmployerProfileRequest,
  CreateEmployerProfileResponse,
  EmployerProfileResponse,
  UpdateEmployerProfileRequest,
} from '../types/employerProfile';

async function createEmployerProfile(
  request: CreateEmployerProfileRequest,
): Promise<CreateEmployerProfileResponse> {
  const { data } = await apiClient.post<CreateEmployerProfileResponse>(
    '/employers/me/profile',
    request,
  );
  return data;
}

async function getEmployerProfile(): Promise<EmployerProfileResponse> {
  const { data } = await apiClient.get<EmployerProfileResponse>(
    '/employers/me/profile',
  );

  return data;
}

async function updateEmployerProfile(
  request: UpdateEmployerProfileRequest,
): Promise<EmployerProfileResponse> {
  const { data } = await apiClient.patch<EmployerProfileResponse>(
    '/employers/me/profile',
    request,
  );

  return data;
}

async function withdrawEmployer(
  request: EmployerWithdrawalRequest,
): Promise<EmployerWithdrawalResponse> {
  const { data } = await apiClient.post<EmployerWithdrawalResponse>(
    '/employers/me/withdrawal',
    request,
  );
  return data;
}

export {
  createEmployerProfile,
  getEmployerProfile,
  updateEmployerProfile,
  withdrawEmployer,
};
