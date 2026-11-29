import type { StudentApplication } from '../types/studentApplication';
import type { RecommendedJob } from '../types/studentMatching';

export function resolveRecommendationHistory(
  job: RecommendedJob,
  applications: StudentApplication[],
): RecommendedJob {
  if (job.applicationStatus !== undefined) return job;
  const matches = applications.filter(
    (item) => item.jobPostingId === job.jobPostingId,
  );
  const existing =
    matches.find((item) => item.status !== 'ENDED') ?? matches[0];
  if (existing) {
    return {
      ...job,
      applicationId: existing.applicationId,
      applicationStatus: existing.status,
      showsApplyButton: false,
      requiresApplicationHistoryCheck: true,
    };
  }
  if (job.applicationId != null || job.jobPostingId === undefined) return job;
  return {
    ...job,
    applicationId: null,
    applicationStatus: null,
    showsApplyButton: true,
    requiresApplicationHistoryCheck: true,
  };
}
