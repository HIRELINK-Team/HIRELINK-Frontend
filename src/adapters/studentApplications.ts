import type {
  StudentApplication,
  StudentApplicationCardModel,
  StudentApplicationDetail,
  StudentApplicationStatus,
} from '../types/studentApplication';
import type {
  StudentEmploymentMatchListItem,
  StudentEmploymentMatchResponse,
} from '../types/studentMatch';

const WAGE_TYPE_LABELS: Record<StudentApplication['wageType'], string> = {
  HOURLY: '시급',
  MONTHLY: '월급',
};

const DAY_LABELS: Record<
  StudentApplicationDetail['workTimes'][number]['dayOfWeek'],
  string
> = {
  MON: '월',
  TUE: '화',
  WED: '수',
  THU: '목',
  FRI: '금',
  SAT: '토',
  SUN: '일',
};

function mapApplicationStatus(
  application: StudentApplication,
): StudentApplicationStatus {
  if (application.status === 'ENDED')
    return mapEndedStatus(application.endReason);
  const statusMap: Record<
    StudentApplication['status'],
    StudentApplicationStatus
  > = {
    COMPLETED: 'HIRED',
    OFFERED: 'OFFER_WAITING',
    WAITING_RESPONSE: 'REVIEWING',
    ENDED: 'CANCELED',
  };

  return statusMap[application.status];
}

function mapEndedStatus(
  reason: string | null | undefined,
): StudentApplicationStatus {
  if (reason === 'EMPLOYER_REJECTED' || reason === 'STUDENT_REJECTED')
    return 'REJECTED';
  if (reason === 'EMPLOYER_RESPONSE_EXPIRED') return 'EMPLOYER_EXPIRED';
  if (reason === 'STUDENT_RESPONSE_EXPIRED') return 'STUDENT_EXPIRED';
  return 'CANCELED';
}

function formatDeadline(deadline: string | null) {
  if (!deadline) return undefined;

  const remainingMilliseconds = Math.max(
    0,
    new Date(deadline).getTime() - Date.now(),
  );
  const remainingHours = Math.floor(remainingMilliseconds / 3_600_000);
  const remainingMinutes = Math.floor(
    (remainingMilliseconds % 3_600_000) / 60_000,
  );

  return `${String(remainingHours).padStart(2, '0')}:${String(remainingMinutes).padStart(2, '0')}`;
}

export function mapStudentApplicationToCardModel(
  application: StudentApplication,
  matchScore: number | null = null,
): StudentApplicationCardModel {
  const responseDeadline =
    application.studentResponseDeadline ?? application.employerResponseDeadline;
  const wageLabel = `${WAGE_TYPE_LABELS[application.wageType]} ${application.wageAmount.toLocaleString('ko-KR')}원`;

  return {
    apiStatus: application.status,
    applicationId: application.applicationId,
    appliedAt: application.appliedAt,
    desiredStartDate: application.desiredStartDate,
    employerResponseDeadline: application.employerResponseDeadline ?? undefined,
    endReason: application.endReason,
    endedAt: application.endedAt,
    expiresAt: responseDeadline ?? undefined,
    id: String(application.applicationId),
    job: {
      countdownLabel: '',
      commuteAndWage: wageLabel,
      companyName: application.workplaceName,
      detail: {
        announcement: null,
        comparisonTags: application.recommendationReasons,
        locationAndDistance: '',
        matchRate: matchScore,
        metrics: [{ label: '급여', value: wageLabel }],
        tags: [],
      },
      id: String(application.applicationId),
      isCountdownActive: false,
      jobPostingId: application.jobPostingId,
      matchDescription: application.recommendationReasons.join(' · '),
      matchRate: matchScore,
      role: `직무 | ${application.jobTitle}`,
      showsApplyButton: false,
    },
    matchId: application.matchId,
    offerId: application.offerId,
    offeredAt: application.offeredAt,
    offerStatus: application.offerStatus,
    startedAt: application.offeredAt ?? application.appliedAt,
    status: mapApplicationStatus(application),
    studentResponseDeadline: application.studentResponseDeadline,
    timerLabel: formatDeadline(responseDeadline),
  };
}

export function mapStudentEmploymentMatchToCardModel(
  match: StudentEmploymentMatchListItem | StudentEmploymentMatchResponse,
  matchScore: number | null = null,
): StudentApplicationCardModel {
  const wageLabel = `${WAGE_TYPE_LABELS[match.wageType]} ${match.wageAmount.toLocaleString('ko-KR')}원`;
  const workTimeLabels =
    'workTimes' in match
      ? match.workTimes.map(
          ({ dayOfWeek, startTime, endTime }) =>
            `${DAY_LABELS[dayOfWeek]} ${startTime}-${endTime}`,
        )
      : [];
  const employerPhoneNumber =
    'contact' in match
      ? match.contact?.phoneNumber
      : 'employerPhoneNumber' in match &&
          typeof match.employerPhoneNumber === 'string'
        ? match.employerPhoneNumber
        : undefined;

  return {
    apiStatus: 'COMPLETED',
    applicationId: match.applicationId,
    desiredStartDate: match.desiredStartDate ?? undefined,
    employerPhoneNumber,
    id: String(match.applicationId),
    job: {
      countdownLabel: '',
      commuteAndWage: wageLabel,
      companyName: match.workplaceName,
      detail: {
        announcement: null,
        comparisonTags: [],
        locationAndDistance:
          'workplaceAddress' in match ? match.workplaceAddress : '',
        matchRate: matchScore,
        metrics: [
          { label: '급여', value: wageLabel },
          ...(match.desiredStartDate
            ? [{ label: '시작일', value: match.desiredStartDate }]
            : []),
          ...workTimeLabels.map((value, index) => ({
            label: `근무${index + 1}`,
            value,
          })),
        ],
        tags: workTimeLabels,
      },
      id: String(match.jobPostingId),
      isCountdownActive: false,
      jobPostingId: match.jobPostingId,
      matchDescription: '',
      matchRate: matchScore,
      role: match.jobTitle,
      showsApplyButton: false,
    },
    matchId: match.matchId,
    offerId: match.offerId,
    startedAt: match.matchedAt,
    status: 'HIRED',
  };
}

function mapDetailStatus(
  application: StudentApplicationDetail,
): StudentApplicationStatus {
  if (application.status === 'COMPLETED') return 'HIRED';
  if (application.status === 'OFFERED') return 'OFFER_WAITING';
  if (application.status === 'WAITING_RESPONSE') return 'REVIEWING';
  return mapEndedStatus(application.endReason);
}

export function mapStudentApplicationDetailToCardModel(
  application: StudentApplicationDetail,
  matchScore: number | null = null,
): StudentApplicationCardModel {
  const wageLabel = `${WAGE_TYPE_LABELS[application.wageType]} ${application.wageAmount.toLocaleString('ko-KR')}원`;
  const workTimeLabels = application.workTimes.map(
    ({ dayOfWeek, startTime, endTime }) =>
      `${DAY_LABELS[dayOfWeek]} ${startTime}-${endTime}`,
  );
  const responseDeadline =
    application.studentResponseDeadline ?? application.employerResponseDeadline;

  return {
    apiStatus: application.status,
    applicationId: application.applicationId,
    appliedAt: application.appliedAt,
    desiredStartDate: application.desiredStartDate,
    employerResponseDeadline: application.employerResponseDeadline ?? undefined,
    endReason: application.endReason,
    endedAt: application.endedAt,
    expiresAt: responseDeadline ?? undefined,
    id: String(application.applicationId),
    job: {
      countdownLabel: '',
      commuteAndWage: wageLabel,
      companyName: application.workplaceName,
      detail: {
        announcement: null,
        comparisonTags: [],
        locationAndDistance: application.workplaceAddress,
        matchRate: matchScore,
        metrics: [
          { label: '급여', value: wageLabel },
          { label: '시작일', value: application.desiredStartDate },
        ],
        tags: workTimeLabels,
      },
      id: String(application.applicationId),
      isCountdownActive: false,
      jobPostingId: application.jobPostingId,
      matchDescription: workTimeLabels.join(' · '),
      matchRate: matchScore,
      role: application.jobTitle,
      showsApplyButton: false,
    },
    matchId: application.matchId,
    offerId: application.offerId,
    offeredAt: application.offeredAt,
    offerStatus: application.offerStatus,
    respondedAt: application.respondedAt,
    startedAt: application.offeredAt ?? application.appliedAt,
    status: mapDetailStatus(application),
    studentResponseDeadline: application.studentResponseDeadline,
    timerLabel: formatDeadline(responseDeadline),
  };
}
