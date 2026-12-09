import type { JobPostingDayOfWeek, RequiredKoreanLevel } from './jobPosting';

export type EmployerApplicationListStatus =
  'WAITING_RESPONSE' | 'OFFERED' | 'COMPLETED';

export type EmployerApplicationStatus = EmployerApplicationListStatus | 'ENDED';

export interface EmployerApplicationListItem {
  applicationId: number;
  status: EmployerApplicationStatus;
  studentDataMasked?: boolean;
  applicantName: string | null;
  hirelinkBadgeActive: boolean;
  profileImageNumber: number | null;
  profileImageUrl: string | null;
  nationality: string | null;
  visaType: string | null;
  topikLevel: number | null;
  matchScore: number | null;
  desiredStartDate: string | null;
  appliedAt: string;
  employerResponseDeadline: string | null;
  offerId: number | null;
  studentResponseDeadline: string | null;
  matchId: number | null;
}

export interface EmployerApplicationListResponse {
  jobPostingId: number;
  capacity: number;
  occupiedCount: number;
  waitingResponseCount: number;
  offeredCount: number;
  completedCount: number;
  applications: EmployerApplicationListItem[];
}

export interface EmployerApplicationListQuery {
  status?: EmployerApplicationStatus;
}

export interface EmployerApplicantCareer {
  careerName: string;
  startMonth: string;
  endMonth: string | null;
  description: string | null;
}

export interface EmployerApplicantWorkTime {
  dayOfWeek: JobPostingDayOfWeek;
  startTime: string;
  endTime: string;
}

export interface EmployerApplicationDetailResponse {
  applicationId: number;
  jobPostingId: number;
  status: EmployerApplicationStatus;
  studentDataMasked?: boolean;
  desiredStartDate: string | null;
  appliedAt: string;
  employerResponseDeadline: string | null;
  applicant: {
    name: string;
    profileImageUrl: string | null;
    nationality: string;
    visaType: string;
    visaExpirationDate: string | null;
    koreanLevel: RequiredKoreanLevel | null;
    topikLevel: number | null;
    careers: EmployerApplicantCareer[];
    availableWorkTimes: EmployerApplicantWorkTime[];
  } | null;
  jobRequirements: {
    workTimes: EmployerApplicantWorkTime[];
    wageAmount: number;
    requiredKoreanLevel: RequiredKoreanLevel | null;
  };
  matchResult: {
    matchScore: number;
    workTimeMatched: boolean;
    experienceMatched: boolean;
    locationMatched: boolean;
    wageMatched: boolean;
    koreanLevelMatched: boolean;
  } | null;
}

export interface RejectApplicationResponse {
  applicationId: number;
  status: 'ENDED';
  endReason: 'EMPLOYER_REJECTED';
  endedAt: string;
}

export interface CreateEmploymentOfferResponse {
  offerId: number;
  applicationId: number;
  offerStatus: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  applicationStatus: EmployerApplicationStatus;
  offeredAt: string;
  studentResponseDeadline: string;
}

export interface ApplicantDocumentMock {
  id: string;
  name: string;
  submittedAt: string;
  expiresAt: string;
  isRegistered?: boolean;
}
