import CountdownTimer from '../common/CountdownTimer';
import EmployerProfileImage from './EmployerProfileImage';
import EmployerStudentName from './EmployerStudentName';
import { useEmployerStudentDocumentsStatus } from '../../hooks/useEmployerStudentDocumentsStatus';
import type { EmployerApplicationListItem } from '../../types/application';
import type { EmployerMatchDetailResponse } from '../../types/match';
import PhoneNumber from './PhoneNumber';
import { formatApplicationDate } from '../../utils/application';
import { getStudentProfileImage } from '../../utils/studentProfileImage';

interface EmployerApplicantRowProps {
  applicant: EmployerApplicationListItem;
  matchDetail?: EmployerMatchDetailResponse;
  isMutating?: boolean;
  onViewDetails: (applicant: EmployerApplicationListItem) => void;
  onReject: (applicant: EmployerApplicationListItem) => void;
  onOffer: (applicant: EmployerApplicationListItem) => void;
}

const APPLICANT_INFO_GRID = 'grid-cols-[73px_104px_104px_104px_104px_104px]';
const HIRED_APPLICANT_INFO_GRID =
  'grid-cols-[73px_104px_104px_104px_128px_160px]';
const APPLICANT_ROW_GRID =
  'grid-cols-[73px_104px_104px_104px_104px_104px_minmax(0,1fr)]';
const HIRED_APPLICANT_ROW_GRID =
  'grid-cols-[73px_104px_104px_104px_128px_160px_minmax(0,1fr)]';

function getMatchRateClassName(matchRate: number | null) {
  if (matchRate === null) return 'bg-[#f2f3f5] text-[#70737c]';
  if (matchRate >= 80) return 'bg-[#dcece8] text-[#007c66]';
  if (matchRate >= 60) return 'bg-[#f6e9da] text-[#b66100]';
  return 'bg-[#fae3e2] text-[#ff4242]';
}

function ActionButton({
  children,
  onClick,
  disabled = false,
}: {
  children: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-10 w-[104px] cursor-pointer items-center justify-center rounded-lg border border-[rgba(112,115,124,0.32)] bg-white px-3 text-sm font-medium whitespace-nowrap text-[#171719] transition-colors hover:bg-[#f4f4f5] active:bg-[#e8eaed] disabled:cursor-not-allowed disabled:text-[#8b95a1]"
    >
      {children}
    </button>
  );
}

function ProfileImage({
  applicant,
  hasTemporaryBadge,
}: {
  applicant: EmployerApplicationListItem;
  hasTemporaryBadge: boolean;
}) {
  const profileImage = applicant.studentDataMasked
    ? null
    : getStudentProfileImage(applicant.profileImageNumber);

  return (
    <EmployerProfileImage
      src={profileImage}
      hasTemporaryBadge={hasTemporaryBadge}
    />
  );
}

function EmployerApplicantRow({
  applicant,
  matchDetail,
  isMutating = false,
  onViewDetails,
  onReject,
  onOffer,
}: EmployerApplicantRowProps) {
  const isCompleted = applicant.status === 'COMPLETED';
  const { hasTemporaryHirelinkBadge } = useEmployerStudentDocumentsStatus(
    isCompleted && !applicant.studentDataMasked && !matchDetail?.studentDataMasked
      ? applicant.matchId
      : null,
  );
  const isWaitingResponse = applicant.status === 'WAITING_RESPONSE';
  const deadline = isWaitingResponse
    ? applicant.employerResponseDeadline
    : applicant.studentResponseDeadline;
  const cardInteractions = {
    role: 'link' as const,
    tabIndex: 0,
    'aria-label': `${applicant.applicantName ?? '유학생 정보 없음'} 상세보기`,
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      if ((event.target as HTMLElement).closest('button, a')) return;
      onViewDetails(applicant);
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onViewDetails(applicant);
      }
    },
  };

  if (isCompleted) {
    return (
      <article {...cardInteractions} className="flex min-h-24 w-full cursor-pointer flex-wrap items-center gap-y-2 rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-[23px] py-3 text-center shadow-[0_2px_4px_rgba(23,23,25,0.1),0_1px_1px_rgba(23,23,25,0.06)] focus-visible:outline-2 focus-visible:outline-[#00b894]">
        <div
          className={`grid w-[673px] shrink-0 items-center ${HIRED_APPLICANT_INFO_GRID}`}
        >
          <ProfileImage
            applicant={applicant}
            hasTemporaryBadge={hasTemporaryHirelinkBadge}
          />
          <EmployerStudentName
            as="strong"
            name={applicant.applicantName ?? '유학생 정보 없음'}
            hasTemporaryBadge={hasTemporaryHirelinkBadge}
            centered
            className="text-base font-medium text-[#171719]"
          />
          <span className="truncate text-base font-medium text-[#70737c]">
            {applicant.nationality}
          </span>
          <span className="truncate text-base font-medium text-[#70737c]">
            {applicant.visaType}
          </span>
          <span className="truncate text-base font-normal text-[#70737c]">
            {formatApplicationDate(matchDetail?.matchedAt.slice(0, 10) ?? null)}
          </span>
          <span className="text-base font-medium text-[#171719]">{!applicant.studentDataMasked && matchDetail?.contact?.phoneNumber ? <PhoneNumber value={matchDetail.contact.phoneNumber} /> : '—'}</span>
        </div>
      </article>
    );
  }

  return (
    <article {...cardInteractions} className="flex min-h-24 w-full cursor-pointer flex-wrap items-center gap-y-2 rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-[23px] py-3 text-center shadow-[0_2px_4px_rgba(23,23,25,0.1),0_1px_1px_rgba(23,23,25,0.06)] focus-visible:outline-2 focus-visible:outline-[#00b894]">
      <div
        className={`grid w-[593px] shrink-0 items-center ${APPLICANT_INFO_GRID}`}
      >
        <ProfileImage applicant={applicant} hasTemporaryBadge={false} />
        <strong className="truncate text-base font-medium text-[#171719]">
          {applicant.applicantName ?? '유학생 정보 없음'}
        </strong>
        <span className="truncate text-base font-medium text-[#70737c]">
          {applicant.nationality}
        </span>
        <span className="truncate text-base font-medium text-[#70737c]">
          {applicant.visaType}
        </span>
        <span
          className={`mx-auto rounded-md px-2 py-1 text-base font-semibold ${getMatchRateClassName(applicant.matchScore)}`}
        >
          {applicant.matchScore === null ? '—' : `${applicant.matchScore}%`}
        </span>
        {deadline ? (
          <CountdownTimer expiresAt={deadline} sizeClassName="text-base" />
        ) : (
          <span className="text-base font-medium text-[#171719]">--:--:--</span>
        )}
      </div>
      <div className="ml-auto flex shrink-0 justify-end gap-2">
        {isWaitingResponse && !applicant.studentDataMasked && (
          <>
            <ActionButton
              disabled={isMutating}
              onClick={() => onReject(applicant)}
            >
              채용 거절
            </ActionButton>
            <button
              type="button"
              onClick={() => onOffer(applicant)}
              disabled={isMutating}
              className="flex h-10 w-[104px] cursor-pointer items-center justify-center rounded-lg bg-[#00b894] px-3 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[#00a886] active:bg-[#00997a] disabled:cursor-not-allowed disabled:bg-[#c7cbd1]"
            >
              채용 제안
            </button>
          </>
        )}
      </div>
    </article>
  );
}

export { APPLICANT_ROW_GRID, HIRED_APPLICANT_ROW_GRID };
export default EmployerApplicantRow;
