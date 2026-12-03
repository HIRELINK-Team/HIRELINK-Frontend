import { getApiErrorResponse } from '../api/errors';

export type StudentHiringRestriction =
  'VISA_EXPIRY_ACCESS_RESTRICTED' | 'D10_HIRING_ACCESS_RESTRICTED';

export function getStudentHiringRestriction(
  error: unknown,
): StudentHiringRestriction | null {
  const code = getApiErrorResponse(error)?.code;
  return code === 'VISA_EXPIRY_ACCESS_RESTRICTED' ||
    code === 'D10_HIRING_ACCESS_RESTRICTED'
    ? code
    : null;
}
