import { apiClient } from './client';
import { validateWorkingConditions } from '../utils/workingConditions';
import type { WorkingConditions } from '../types/studentWorkingConditions';

export async function getEmployerWorkingConditions(
  matchId: number,
): Promise<WorkingConditions> {
  if (!Number.isSafeInteger(matchId) || matchId <= 0) {
    throw new Error('Invalid matchId: expected a positive safe integer');
  }

  const { data } = await apiClient.get<WorkingConditions>(
    `/employers/me/matches/${matchId}/working-conditions`,
  );
  return validateWorkingConditions(data);
}
