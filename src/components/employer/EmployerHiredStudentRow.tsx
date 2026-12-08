import type { EmployerMatchDetailResponse, EmployerMatchListItem } from '../../types/match';
import PhoneNumber from './PhoneNumber';
import EmployerProfileImage from './EmployerProfileImage';
import EmployerStudentName from './EmployerStudentName';
import { useEmployerStudentDocumentsStatus } from '../../hooks/useEmployerStudentDocumentsStatus';
import { formatApplicationWorkTimes } from '../../utils/application';
import { formatWage } from '../../utils/jobPosting';
import { getStudentProfileImage } from '../../utils/studentProfileImage';
import { DAY_OF_WEEK_VALUES } from '../../types/workSchedule';

interface EmployerHiredStudentRowProps {
  match: EmployerMatchListItem;
  detail?: EmployerMatchDetailResponse;
  selecting?: boolean;
  selected?: boolean;
  onSelect?: (matchId: number) => void;
  onViewDetails: (matchId: number) => void;
}

function ProfileImage({
  match,
  hasTemporaryBadge,
}: {
  match: EmployerMatchListItem;
  hasTemporaryBadge: boolean;
}) {
  return (
    <EmployerProfileImage
      hasTemporaryBadge={hasTemporaryBadge}
      src={
        match.studentDataMasked
          ? null
          : getStudentProfileImage(match.student?.profileImageNumber ?? null)
      }
    />
  );
}

function EmployerHiredStudentRow({
  match,
  detail,
  selecting = false,
  selected = false,
  onSelect,
  onViewDetails,
}: EmployerHiredStudentRowProps) {
  const { hasTemporaryHirelinkBadge } = useEmployerStudentDocumentsStatus(
    !match.studentDataMasked && !detail?.studentDataMasked ? match.matchId : null,
  );
  const contact = match.studentDataMasked ? null : detail?.contact;
  const studentName = match.student?.name ?? contact?.name ?? '유학생 정보 없음';
  const schedule = detail?.workTimes.length
    ? formatApplicationWorkTimes(
        [...detail.workTimes].sort(
          (left, right) =>
            DAY_OF_WEEK_VALUES.indexOf(left.dayOfWeek) -
              DAY_OF_WEEK_VALUES.indexOf(right.dayOfWeek) ||
            left.startTime.localeCompare(right.startTime),
        ),
      ).replace(/:00\b/g, '')
    : null;
  const handleCardAction = () => selecting ? onSelect?.(match.matchId) : onViewDetails(match.matchId);

  return (
    <article role="button" tabIndex={0} aria-label={`${studentName} ${selecting ? '선택' : '상세보기'}`} onClick={(event) => { if (!(event.target as HTMLElement).closest('button, input, a')) handleCardAction(); }} onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); handleCardAction(); } }} className={`flex min-h-24 w-full cursor-pointer flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border bg-white px-6 py-4 shadow-[0_2px_4px_rgba(23,23,25,0.1),0_1px_1px_rgba(23,23,25,0.06)] focus-visible:outline-2 focus-visible:outline-[#00b894] ${selected ? 'border-[#00b894]' : 'border-[rgba(112,115,124,0.16)]'}`}>
      {selecting && <span className="relative flex size-5 shrink-0 items-center justify-center"><input type="checkbox" aria-label={`${studentName} 선택`} checked={selected} onChange={() => onSelect?.(match.matchId)} className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0" /><span className="pointer-events-none absolute inset-0 rounded-[5px] border border-[#c7cbd1] bg-white peer-checked:border-[#00b894] peer-checked:bg-[#00b894] peer-focus-visible:ring-2 peer-focus-visible:ring-[#00b894]/40" /><svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute hidden size-3.5 text-white peer-checked:block" fill="none"><path d="m3.25 8.25 3 3 6.5-6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}
      <div className="grid min-w-0 flex-1 grid-cols-[48px_minmax(180px,1fr)_minmax(180px,1.5fr)] items-center gap-5">
        <ProfileImage
          match={match}
          hasTemporaryBadge={hasTemporaryHirelinkBadge}
        />

        <div className="min-w-0">
          <EmployerStudentName
            as="h2"
            name={studentName}
            hasTemporaryBadge={hasTemporaryHirelinkBadge}
            className="text-base font-medium text-[#171719]"
          />
          <p className="mt-1 truncate text-sm font-medium text-[#70737c]">
            {formatWage(match.wageType, match.wageAmount)}{schedule ? ` · ${schedule}` : ''}
          </p>
        </div>

        <div className="min-w-0">
          <p className="text-xs text-[#70737c]">전화번호</p>
          <p className="mt-1 text-base font-medium text-[#171719]">{contact?.phoneNumber ? <PhoneNumber value={contact.phoneNumber} /> : '—'}</p>
        </div>

      </div>
    </article>
  );
}

export default EmployerHiredStudentRow;
