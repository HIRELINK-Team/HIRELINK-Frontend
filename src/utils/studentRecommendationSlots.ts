import type { RecommendedJob } from '../types/studentMatching';

// Keep surviving postings in their slots, using only the newly returned server jobs.
export function replaceCompletedRecommendationSlot(
  current: readonly RecommendedJob[],
  incoming: readonly RecommendedJob[],
  completedJobPostingId: number,
): RecommendedJob[] {
  const remaining = incoming.filter(
    (job) => job.jobPostingId !== completedJobPostingId,
  );
  const slots = current.slice(0, 3).map((job) => {
    if (job.jobPostingId === completedJobPostingId) return undefined;
    const index = remaining.findIndex(
      (candidate) => candidate.jobPostingId === job.jobPostingId,
    );
    return index >= 0 ? remaining.splice(index, 1)[0] : undefined;
  });

  return [
    ...slots
      .map((job) => job ?? remaining.shift())
      .filter((job): job is RecommendedJob => job !== undefined),
    ...remaining,
  ];
}
