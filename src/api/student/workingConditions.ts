import { apiClient } from '../client';
import { validateWorkingConditions } from '../../utils/workingConditions';
import type { WorkingConditions } from '../../types/studentWorkingConditions';

export async function getWorkingConditions(): Promise<WorkingConditions> {
  const { data } = await apiClient.get<WorkingConditions>(
    '/students/me/working-conditions',
  );
  return validateWorkingConditions(data);
}
