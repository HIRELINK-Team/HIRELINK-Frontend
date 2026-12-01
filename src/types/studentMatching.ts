export type RecommendedJobDetailMetric = {
  label: string;
  value: string;
};

export type RecommendedJobDetail = {
  announcement: string | null;
  comparisonTags: string[];
  locationAndDistance: string;
  matchRate: number | null;
  metrics: RecommendedJobDetailMetric[];
  tags: string[];
  walkingTimeMinutes?: number | null;
};

export type RecommendedJob = {
  requiresApplicationHistoryCheck?: boolean;
  applicationId?: number | null;
  applicationStatus?:
    'WAITING_RESPONSE' | 'OFFERED' | 'COMPLETED' | 'ENDED' | null;
  countdownLabel: string;
  commuteAndWage: string;
  companyName: string;
  detail: RecommendedJobDetail;
  id: string;
  isCountdownActive: boolean;
  jobPostingId?: number;
  latitude?: number;
  longitude?: number;
  matchDescription: string;
  matchRate: number | null;
  rank?: number;
  recommendationId?: number;
  recommendationExpiresAt?: string;
  workStartDate?: string | null;
  role: string;
  showsApplyButton: boolean;
};

export type StudentOfferAction = 'accept' | 'decline';

export type StudentMatchingView =
  | 'result'
  | 'detail'
  | 'startDate'
  | 'startDateSelection'
  | 'confirm'
  | 'complete'
  | 'offer'
  | 'refresh';
