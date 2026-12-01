import { getAuthSessionVersion } from '../api/accessToken';
import type { StudentRecommendation } from '../types/studentRecommendation';

let scoreSession: number | null = null;
const scoresByJobPostingId = new Map<number, number>();

function getSessionScores() {
  const session = getAuthSessionVersion();
  if (scoreSession !== session) {
    scoreSession = session;
    scoresByJobPostingId.clear();
  }
  return scoresByJobPostingId;
}

// Keep only actual server scores; never reuse another account's recommendation data.
export function rememberStudentMatchScores(
  session: number,
  recommendations: readonly Pick<
    StudentRecommendation,
    'jobPostingId' | 'matchScore'
  >[],
) {
  if (session !== getAuthSessionVersion()) return;
  const scores = getSessionScores();
  for (const recommendation of recommendations) {
    if (
      Number.isSafeInteger(recommendation.jobPostingId) &&
      Number.isFinite(recommendation.matchScore)
    ) {
      scores.set(recommendation.jobPostingId, recommendation.matchScore);
    }
  }
}

export function getStudentMatchScore(jobPostingId: number): number | null {
  return getSessionScores().get(jobPostingId) ?? null;
}
