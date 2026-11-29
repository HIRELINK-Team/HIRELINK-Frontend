import type { EmployerMatchDetailResponse, EmployerMatchListItem } from '../../types/match';
import PhoneNumber from './PhoneNumber';
import { formatApplicationWorkTimes } from '../../utils/application';
import { formatWage } from '../../utils/jobPosting';

interface EmployerHiredStudentRowProps {
  match: EmployerMatchListItem;
  detail?: EmployerMatchDetailResponse;
  selecting?: boolean;
  selected?: boolean;
  onSelect?: (matchId: number) => void;
  onViewDetails: (matchId: number) => void;
}

function ProfileImage({ match }: { match: EmployerMatchListItem }) {
  const profileImageUrl = match.student?.profileImageUrl;
  return profileImageUrl ? (
    <img
      src={profileImageUrl}
      alt=""
      className="size-12 rounded-full bg-[#e1e2e4] object-cover"
    />
  ) : (
    <div aria-hidden="true" className="size-12 rounded-full bg-[#e1e2e4]" />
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
  const studentName = match.student?.name ?? detail?.contact.name ?? '유학생 정보 없음';
  const schedule = detail?.workTimes.length
    ? formatApplicationWorkTimes(detail.workTimes).replace(/:00\b/g, '')
    : null;
  const handleCardAction = () => selecting ? onSelect?.(match.matchId) : onViewDetails(match.matchId);

  return (
    <article role="button" tabIndex={0} aria-label={`${studentName} ${selecting ? '선택' : '상세보기'}`} onClick={(event) => { if (!(event.target as HTMLElement).closest('button, input, a')) handleCardAction(); }} onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); handleCardAction(); } }} className={`flex min-h-24 w-full cursor-pointer flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border bg-white px-6 py-4 shadow-[0_2px_4px_rgba(23,23,25,0.1),0_1px_1px_rgba(23,23,25,0.06)] focus-visible:outline-2 focus-visible:outline-[#00b894] ${selected ? 'border-[#00b894]' : 'border-[rgba(112,115,124,0.16)]'}`}>
      {selecting && <input type="checkbox" aria-label={`${studentName} 선택`} checked={selected} onChange={() => onSelect?.(match.matchId)} className="size-5 shrink-0 cursor-pointer accent-[#00b894]" />}
      <div className="grid min-w-0 flex-1 grid-cols-[48px_minmax(180px,1fr)_minmax(180px,1.5fr)] items-center gap-5">
        <ProfileImage match={match} />

        <div className="min-w-0">
          <h2 className="truncate text-base font-medium text-[#171719]">
            {studentName}
          </h2>
          <p className="mt-1 truncate text-sm font-medium text-[#70737c]">
            {formatWage(match.wageType, match.wageAmount)}{schedule ? ` · ${schedule}` : ''}
          </p>
        </div>

        <div className="min-w-0">
          <p className="text-xs text-[#70737c]">전화번호</p>
          <p className="mt-1 text-base font-medium text-[#171719]">{detail?.contact.phoneNumber ? <PhoneNumber value={detail.contact.phoneNumber} /> : '—'}</p>
        </div>

      </div>
    </article>
  );
}

export default EmployerHiredStudentRow;
