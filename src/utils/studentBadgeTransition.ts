import type { StudentDocumentCompletion } from '../api/student/studentDocumentStatus';

type BadgeSnapshot = { completion: StudentDocumentCompletion; active: boolean };

export function isNewStudentBadgeActivation(
  before: BadgeSnapshot | null,
  after: BadgeSnapshot,
): boolean {
  const count = (completion: StudentDocumentCompletion) =>
    [
      completion.registrationIncluded,
      completion.enrollmentIncluded,
      completion.transcriptIncluded,
      completion.topikIncluded,
    ].filter(Boolean).length;
  return (
    before !== null &&
    !before.active &&
    count(before.completion) < 4 &&
    count(after.completion) === 4 &&
    after.completion.completionPercentage === 100 &&
    after.active
  );
}
