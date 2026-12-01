import { getAuthSessionVersion } from '../api/accessToken';
import type { StudentApplication } from '../types/studentApplication';
import type { RecommendedJob } from '../types/studentMatching';
import type { StudentRecommendationsResponse } from '../types/studentRecommendation';
import {
  hasStudentMatchingDeadlineExpired,
  RECOMMENDATION_LIFETIME_MS,
} from './studentMatchingDeadline';

type RecommendationSnapshot = {
  batchId: number;
  generatedAt: string;
  jobs: readonly RecommendedJob[];
};

let currentSession: number | null = null;
let snapshot: RecommendationSnapshot | null = null;
let conditionsRefreshed = false;
let noticePending = false;
let pendingReplacement: {
  snapshot: RecommendationSnapshot;
  history: readonly StudentApplication[];
} | null = null;

function ensureSession(session: number) {
  if (session !== getAuthSessionVersion()) return false;
  if (currentSession !== session) {
    currentSession = session;
    snapshot = null;
    conditionsRefreshed = false;
    noticePending = false;
    pendingReplacement = null;
  }
  return true;
}

export function markMatchingConditionsRefreshed(session: number) {
  if (ensureSession(session)) conditionsRefreshed = true;
}

export function getRecommendationSnapshot(session: number) {
  return ensureSession(session) ? snapshot : null;
}

export function hasRecommendationRefreshNotice(session: number) {
  return ensureSession(session) && noticePending;
}

export function dismissRecommendationRefreshNotice(session: number) {
  if (ensureSession(session)) noticePending = false;
}

function hasNotifiableRemoval(
  previous: RecommendationSnapshot | null,
  response: Pick<StudentRecommendationsResponse, 'batchId' | 'generatedAt'>,
  jobs: readonly RecommendedJob[],
  history: readonly StudentApplication[],
  now = Date.now(),
) {
  if (!previous) return false;
  const incomingIds = new Set(jobs.map((job) => job.jobPostingId));
  const batchExpired =
    response.batchId !== previous.batchId &&
    Number.isFinite(Date.parse(previous.generatedAt)) &&
    now >= Date.parse(previous.generatedAt) + RECOMMENDATION_LIFETIME_MS;

  return previous.jobs.some((job) => {
    if (incomingIds.has(job.jobPostingId)) return false;
    const application = history.find((item) =>
      job.applicationId != null
        ? item.applicationId === job.applicationId
        : item.jobPostingId === job.jobPostingId,
    );
    if (
      application?.status === 'COMPLETED' ||
      job.applicationStatus === 'COMPLETED'
    )
      return false;
    if (application?.status === 'ENDED') {
      return (
        application.endReason === 'EMPLOYER_REJECTED' ||
        application.endReason === 'EMPLOYER_RESPONSE_EXPIRED' ||
        application.endReason === 'STUDENT_RESPONSE_EXPIRED'
      );
    }
    return (
      hasStudentMatchingDeadlineExpired(job, application, now) || batchExpired
    );
  });
}

export function isNotifiableRecommendationReplacement(
  previous: RecommendationSnapshot | null,
  response: Pick<StudentRecommendationsResponse, 'batchId' | 'generatedAt'>,
  jobs: readonly RecommendedJob[],
  history: readonly StudentApplication[],
  now = Date.now(),
) {
  if (!previous) return false;
  const previousIds = new Set(previous.jobs.map((job) => job.jobPostingId));
  return (
    jobs.some((job) => !previousIds.has(job.jobPostingId)) &&
    hasNotifiableRemoval(previous, response, jobs, history, now)
  );
}

export function rememberRecommendationRefresh(
  session: number,
  response: Pick<StudentRecommendationsResponse, 'batchId' | 'generatedAt'>,
  jobs: readonly RecommendedJob[],
  history: readonly StudentApplication[],
  silent = false,
) {
  if (!ensureSession(session)) return false;
  const previous = pendingReplacement?.snapshot ?? snapshot;
  const latestHistory = [
    ...new Map(
      [...(pendingReplacement?.history ?? []), ...history].map(
        (application) => [application.applicationId, application],
      ),
    ).values(),
  ];
  const visibleJobs = jobs.slice(0, 3);
  const replaced = isNotifiableRecommendationReplacement(
    previous,
    response,
    visibleJobs,
    latestHistory,
  );
  if (!silent && (conditionsRefreshed || replaced)) {
    noticePending = true;
  }
  if (silent || conditionsRefreshed || replaced) pendingReplacement = null;
  else if (
    previous &&
    hasNotifiableRemoval(previous, response, visibleJobs, latestHistory)
  ) {
    // If the server has no replacement yet, notify only when a real new job arrives.
    pendingReplacement = { snapshot: previous, history: latestHistory };
  }
  conditionsRefreshed = false;
  snapshot = {
    batchId: response.batchId,
    generatedAt: response.generatedAt,
    jobs: visibleJobs,
  };
  return noticePending;
}
