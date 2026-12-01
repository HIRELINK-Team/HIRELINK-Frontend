import type { StudentApplication } from '../types/studentApplication';
import type { RecommendedJob } from '../types/studentMatching';

export const RECOMMENDATION_LIFETIME_MS = 24 * 60 * 60 * 1_000;

type MatchingApplication = Pick<StudentApplication, 'status'> &
  Partial<
    Pick<
      StudentApplication,
      'employerResponseDeadline' | 'studentResponseDeadline'
    >
  >;

export function getRecommendationExpiresAt(generatedAt?: string) {
  const generatedTime = generatedAt ? Date.parse(generatedAt) : NaN;
  const expiresAt = generatedTime + RECOMMENDATION_LIFETIME_MS;
  return Number.isFinite(expiresAt) &&
    !Number.isNaN(new Date(expiresAt).getTime())
    ? new Date(expiresAt).toISOString()
    : undefined;
}

export function getStudentMatchingDeadline(
  job: Pick<RecommendedJob, 'applicationStatus' | 'recommendationExpiresAt'>,
  application?: MatchingApplication,
) {
  const status = application?.status ?? job.applicationStatus;
  if (status === 'WAITING_RESPONSE')
    return application?.employerResponseDeadline;
  if (status === 'OFFERED') return application?.studentResponseDeadline;
  if (status === 'COMPLETED' || status === 'ENDED') return undefined;
  return job.recommendationExpiresAt;
}

export function hasStudentMatchingDeadlineExpired(
  job: Pick<RecommendedJob, 'applicationStatus' | 'recommendationExpiresAt'>,
  application?: MatchingApplication,
  now = Date.now(),
) {
  const deadline = getStudentMatchingDeadline(job, application);
  return !!deadline && Date.parse(deadline) <= now;
}
