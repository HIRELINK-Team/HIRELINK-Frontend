import type { EmployerStudentDocumentsResponse } from '../types/employerStudentDocuments';

/**
 * TEMP: Registration completeness is NOT the real, currently valid HIRELINK badge.
 * Replace this predicate and its status lookups with backend hirelinkBadgeActive
 * when that explicit contract becomes available. Never use it for permissions.
 */
export function hasTemporaryHirelinkBadge(
  status: EmployerStudentDocumentsResponse | null,
): boolean {
  return (
    status?.totalCount === 4 &&
    status.registeredCount === 4 &&
    ['registration', 'enrollment', 'transcript', 'topik'].every((kind) =>
      status.documents.some(
        (document) => document.kind === kind && document.registered === true,
      ),
    )
  );
}
