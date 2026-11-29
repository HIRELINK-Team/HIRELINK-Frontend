import { apiClient } from '../client';

export type StudentWithdrawalResponse = {
  requestedAt?: string;
  recoveryDeadline?: string;
};

export async function withdrawStudent(): Promise<StudentWithdrawalResponse> {
  const { data } = await apiClient.post<StudentWithdrawalResponse>(
    '/students/me/withdrawal',
    { confirmed: true },
  );
  return data;
}
