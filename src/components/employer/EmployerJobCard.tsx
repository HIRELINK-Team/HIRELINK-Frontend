import { useState } from 'react';
import type { JobPostingListItem } from '../../types/jobPosting';
import type { EmployerApplicationListResponse } from '../../types/application';
import {
  formatJobPostingSummary,
  getSeoulTodayIsoDate,
} from '../../utils/jobPosting';
import { getStudentProfileImage } from '../../utils/studentProfileImage';

interface EmployerJobCardProps {
  job: JobPostingListItem;
  applicationList?: EmployerApplicationListResponse;
  onViewApplicants: (job: JobPostingListItem) => void;
  onEdit: (job: JobPostingListItem) => void;
  onClose: (job: JobPostingListItem) => void;
  onViewDetail?: (job: JobPostingListItem) => void;
}

function getDeadlineLabel(deadline: string | null) {
  if (!deadline) return '마감일 미입력';
  const today = new Date(`${getSeoulTodayIsoDate()}T00:00:00Z`);
  const deadlineDate = new Date(`${deadline}T00:00:00Z`);
  const days = Math.ceil(
    (deadlineDate.getTime() - today.getTime()) / (24 * 60 * 60 * 1000),
  );
  return days >= 0 ? `마감 D-${days}` : '마감일 경과';
}

function EmployerJobCard({
  job,
  applicationList,
  onViewApplicants,
  onEdit,
  onClose,
  onViewDetail,
}: EmployerJobCardProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const imageNumber =
    typeof job.workplaceId === 'number' &&
    Number.isSafeInteger(job.workplaceId) &&
    job.workplaceId > 0
      ? ((job.workplaceId - 1) % 20) + 1
      : null;
  const workplaceImage = getStudentProfileImage(imageNumber);
  const isRecruiting = job.status === 'RECRUITING';
  const isDraft = job.status === 'DRAFT';
  const capacity = applicationList?.capacity ?? 0;
  const occupiedCount = applicationList?.occupiedCount ?? 0;
  const progress = capacity > 0 ? Math.min(100, Math.max(0, (occupiedCount / capacity) * 100)) : 0;
  const statusLabel = isDraft
    ? '임시 저장'
    : isRecruiting
      ? getDeadlineLabel(job.applicationDeadlineDate)
      : '마감';

  return (
    <article className="flex min-h-24 items-center justify-between gap-6 rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-6 py-4 shadow-[0_2px_4px_rgba(23,23,25,0.1),0_1px_1px_rgba(23,23,25,0.06)]">
      <div className="flex min-w-0 items-center gap-5">
        {workplaceImage && failedImage !== workplaceImage ? (
          <img
            src={workplaceImage}
            alt=""
            className="size-12 shrink-0 rounded-full bg-[#e6e8e9] object-cover"
            onError={() => setFailedImage(workplaceImage)}
          />
        ) : (
          <div
            aria-hidden="true"
            className="size-12 shrink-0 rounded-full bg-[#e6e8e9]"
          />
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-lg leading-[1.25] font-medium text-[#1d1f20]">
              {onViewDetail ? <button type="button" className="cursor-pointer text-left hover:underline" onClick={() => onViewDetail(job)}>{job.jobRole ?? '직무 미입력'}</button> : (job.jobRole ?? '직무 미입력')}
            </h2>
            <span className="flex h-[23px] items-center rounded-md bg-[#f3f4f4] px-1.5 text-xs font-medium whitespace-nowrap text-[#55595b]">
              {statusLabel}
            </span>
          </div>
          <p className="mt-1 text-base leading-[1.25] font-normal text-[#707577]">
            {formatJobPostingSummary(job)}
          </p>
        </div>
      </div>

      {job.status !== 'CLOSED' && (
        <div className="flex shrink-0 items-center gap-2">
          {isRecruiting && applicationList && (
            <div className="mr-2 w-28" aria-label={`지원자 ${occupiedCount} / ${capacity}명`}>
              <p className="mb-1 text-sm font-medium text-[#191f28]">지원자 <span className="font-semibold text-[#00b894]">{occupiedCount}</span> / {capacity}명</p>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#e5e8eb]" role="progressbar" aria-label="지원자 현황" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
                <div className="h-full rounded-full bg-[#00b894]" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
          {isRecruiting && (
            <button
              type="button"
              onClick={() => onViewApplicants(job)}
              className="flex h-10 w-28 cursor-pointer items-center justify-center rounded-lg border border-[rgba(112,115,124,0.32)] bg-white px-2.5 text-sm font-medium text-[#171719] transition-colors hover:bg-[#f4f4f5]"
            >
              지원자 보기
            </button>
          )}
          <button
            type="button"
            onClick={() => onEdit(job)}
            className="flex h-10 w-28 cursor-pointer items-center justify-center rounded-lg border border-[rgba(112,115,124,0.32)] bg-white px-3.5 text-sm font-medium text-[#171719] transition-colors hover:bg-[#f4f4f5]"
          >
            {isDraft ? '이어서 작성' : '수정'}
          </button>
          {isRecruiting && (
            <button
              type="button"
              onClick={() => onClose(job)}
              className="flex h-10 w-28 cursor-pointer items-center justify-center rounded-lg border border-[rgba(112,115,124,0.32)] bg-white px-3.5 text-sm font-medium text-[#171719] transition-colors hover:bg-[#f4f4f5]"
            >
              모집 마감
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export default EmployerJobCard;
