import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import calendarIcon from '../../../assets/icons/student/matching/job-calendar.svg';
import roleIcon from '../../../assets/icons/student/matching/job-role.svg';
import timeIcon from '../../../assets/icons/student/matching/job-time.svg';
import wageIcon from '../../../assets/icons/student/matching/job-wage.svg';
import detailBackIcon from '../../../assets/icons/student/matching/detail-back.svg';
import detailMapPinIcon from '../../../assets/icons/student/matching/detail-map-pin.svg';
import detailContactPhoneIcon from '../../../assets/icons/student/matching/detail-contact-phone.svg';
import detailCallPhoneIcon from '../../../assets/icons/student/matching/detail-call-phone.svg';
import storeInfoChevronIcon from '../../../assets/icons/student/profile/dropdown-chevron.svg';
import type { RecommendedJob } from '../../../types/studentMatching';
import {
  formatDistrictAndWalkingTime,
  formatMatchingComparisonTags,
} from '../../../utils/studentMatchingDisplay';
import { translateMatchingText } from './translateMatchingText';
import { RecommendedJobMap } from './RecommendedJobMap';

type RecommendedJobDetailProps = {
  job: RecommendedJob;
  onApply?: (job: RecommendedJob) => void;
  onBack?: () => void;
  context?: 'matching' | 'application';
  contactPhone?: string | null;
  canRespondToOffer?: boolean;
  isOfferActionPending?: boolean;
  onAcceptOffer?: () => void;
  onDeclineOffer?: () => void;
};

function getRoleLabel(role: string, fallback: string) {
  return role.replace(/^직무\s*\|\s*/, '') || fallback;
}

function getWorkTimeSummary(
  job: RecommendedJob,
  missingDays: string,
  missingHours: string,
) {
  const values = job.detail.metrics
    .filter((metric) => metric.label.startsWith('근무'))
    .map((metric) => metric.value);
  const days = values.map((value) => value.split(' ')[0]).filter(Boolean);
  const times = values
    .map((value) => value.split(' ').slice(1).join(' '))
    .filter(Boolean);

  return {
    dayLabel: days.length > 0 ? days.join(' · ') : missingDays,
    timeLabel: times.length > 0 ? [...new Set(times)].join(', ') : missingHours,
  };
}

function JobInformationRow({
  icon,
  value,
  expanded,
}: {
  icon: string;
  value: string;
  expanded: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center gap-[22px]">
      <span className="flex size-4 shrink-0 items-center justify-center">
        <img alt="" className="block max-h-4 max-w-4" src={icon} />
      </span>
      <span
        className={`min-w-0 text-[15px] leading-[1.5] ${expanded ? 'break-words whitespace-normal' : 'truncate'}`}
      >
        {value}
      </span>
    </div>
  );
}

export function RecommendedJobDetail({
  job,
  onApply,
  onBack,
  context = 'matching',
  contactPhone = null,
  canRespondToOffer = false,
  isOfferActionPending = false,
  onAcceptOffer,
  onDeclineOffer,
}: RecommendedJobDetailProps) {
  const { i18n, t } = useTranslation();
  const [isStoreInfoExpanded, setIsStoreInfoExpanded] = useState(false);
  const storeInfoId = useId();
  const isEnglish = i18n.resolvedLanguage === 'en';
  const isApplication = context === 'application';
  const isHired = job.applicationStatus === 'COMPLETED';
  const showOfferActions =
    job.applicationStatus === 'OFFERED' && canRespondToOffer;
  const phone = isHired ? contactPhone?.trim() : null;
  const applicationStatusLabel =
    job.applicationStatus === 'WAITING_RESPONSE'
      ? t('matching.applicationCompleteStatus')
      : job.applicationStatus === 'OFFERED'
        ? t('matching.offerPendingStatus')
        : job.applicationStatus === 'COMPLETED'
          ? isEnglish
            ? 'Hiring completed'
            : '채용 완료'
          : job.applicationStatus === 'ENDED'
            ? isEnglish
              ? 'Application ended'
              : '지원 종료'
            : job.showsApplyButton
              ? null
              : isEnglish
                ? 'Application unavailable'
                : '지원할 수 없음';
  const wageLabel =
    job.detail.metrics.find((metric) => metric.label === '급여')?.value ??
    t('matching.wageFallback');
  const { dayLabel, timeLabel } = getWorkTimeSummary(
    job,
    t('matching.workDaysFallback'),
    t('matching.workHoursFallback'),
  );
  const comparisonTags = formatMatchingComparisonTags(
    job.detail.comparisonTags,
  ).slice(0, 2);
  const locationLabel = formatDistrictAndWalkingTime(
    job.detail.locationAndDistance,
    job.detail.walkingTimeMinutes,
  );

  return (
    <main className="relative mx-auto h-[min(844px,100dvh)] w-full max-w-[390px] overflow-hidden bg-[#F5F5F5] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#1D1F20]">
      <div
        className={`absolute top-0 z-0 w-full overflow-hidden ${isHired ? 'h-[409px]' : 'h-[432px]'}`}
      >
        <RecommendedJobMap
          address={job.detail.locationAndDistance}
          latitude={job.latitude}
          longitude={job.longitude}
        />
      </div>

      <button
        aria-label={t(
          isApplication
            ? 'applications.back'
            : 'matching.backToRecommendations',
        )}
        className="absolute top-[45px] left-6 z-20 flex size-[44px] items-center justify-center rounded-full border-0 bg-[#F5F5F5] p-0 shadow-[0_1px_3.25px_rgba(0,0,0,0.25)]"
        type="button"
        onClick={onBack}
      >
        <img alt="" src={detailBackIcon} />
      </button>
      {!isHired && (
        <span className="absolute top-[46px] right-6 z-20 flex h-[42px] items-center gap-[5px] rounded-[30px] bg-[#F5F5F5] px-[15px] text-[15px] leading-[1.5] font-medium shadow-[0_1px_3.25px_rgba(0,0,0,0.25)]">
          <img alt="" src={detailMapPinIcon} />
          {t('matching.viewMap')}
        </span>
      )}

      <section
        className={`absolute right-0 bottom-0 left-0 z-10 rounded-t-[30px] bg-[#F5F5F5] px-6 pt-[26px] shadow-[0_-3px_35px_rgba(0,0,0,0.15)] ${isHired ? 'top-[369px]' : 'top-[392px]'}`}
      >
        <div className="h-full overflow-y-auto pb-[130px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <h1 className="m-0 truncate text-[26px] leading-[1.5] font-semibold">
            {job.companyName || t('matching.workplaceFallback')}
          </h1>
          <p className="mt-1 mb-0 truncate text-[13px] leading-[1.5] text-[#909597]">
            {locationLabel}
          </p>

          <div className="mt-[17px] grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <div className="flex min-w-0 gap-[5px] overflow-hidden">
              {comparisonTags.map((tag) => (
                <span
                  className={`flex h-[34px] shrink-0 items-center justify-center rounded-[30px] bg-[#E6E8E9] leading-[1.5] font-medium whitespace-nowrap ${isEnglish ? 'px-2 text-[11px]' : 'px-[13.636px] text-[13px]'}`}
                  key={tag}
                >
                  {translateMatchingText(tag, t)}
                </span>
              ))}
            </div>
            <p className="m-0 flex shrink-0 items-baseline gap-1 whitespace-nowrap">
              <span className="text-[26px] leading-[1.5] font-semibold text-[#009376]">
                {job.detail.matchRate ?? '—'}%
              </span>
              <span className="text-[13px] leading-[1.5] text-[#909597]">
                {t('matching.matchFit')}
              </span>
            </p>
          </div>

          <div className="mt-[19px] border-t-[0.7px] border-[#D3D6D7]" />

          <div className="relative mt-[22px]">
            <h2 className="m-0 pr-[44px] text-[17px] leading-[1.5] font-semibold">
              {t('matching.storeInformation')}
            </h2>
            <button
              aria-controls={storeInfoId}
              aria-expanded={isStoreInfoExpanded}
              aria-label={t(
                isStoreInfoExpanded
                  ? 'matching.collapseStoreInformation'
                  : 'matching.expandStoreInformation',
              )}
              className="absolute top-1/2 right-0 flex size-[44px] -translate-y-1/2 items-center justify-center rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-[#009376]"
              type="button"
              onClick={() => setIsStoreInfoExpanded((expanded) => !expanded)}
            >
              <img
                alt=""
                className={`h-4 w-[9px] ${isStoreInfoExpanded ? 'rotate-90' : '-rotate-90'}`}
                src={storeInfoChevronIcon}
              />
            </button>
          </div>
          <div className="mt-[13px] flex flex-col gap-1" id={storeInfoId}>
            {phone && (
              <a
                className="flex items-center gap-[22px] text-[15px] leading-[1.5] font-medium text-[#009376] underline"
                href={`tel:${phone.replace(/[^+\d]/g, '')}`}
              >
                <span className="flex size-4 shrink-0 items-center justify-center">
                  <img
                    alt=""
                    className="size-[13px]"
                    src={detailContactPhoneIcon}
                  />
                </span>
                T. {phone}
              </a>
            )}
            <JobInformationRow
              expanded={isStoreInfoExpanded}
              icon={roleIcon}
              value={getRoleLabel(job.role, t('matching.roleFallback'))}
            />
            <JobInformationRow
              expanded={isStoreInfoExpanded}
              icon={wageIcon}
              value={wageLabel}
            />
            <JobInformationRow
              expanded={isStoreInfoExpanded}
              icon={calendarIcon}
              value={dayLabel}
            />
            <JobInformationRow
              expanded={isStoreInfoExpanded}
              icon={timeIcon}
              value={timeLabel}
            />
          </div>
        </div>

        <div className="absolute right-0 bottom-0 left-0 h-[115px] bg-[#F5F5F5] px-6 pt-[21px] shadow-[0_-6px_20px_rgba(0,0,0,0.05)]">
          {isHired && phone ? (
            <a
              href={`tel:${phone.replace(/[^+\d]/g, '')}`}
              className="flex h-[57px] w-full items-center justify-center gap-2 rounded-[15px] bg-[#00B894] text-[20px] font-medium text-[#F5F5F5]"
            >
              <img alt="" className="size-[18px]" src={detailCallPhoneIcon} />
              {t('applications.call')}
            </a>
          ) : isHired ? (
            <button
              disabled
              type="button"
              className="flex h-[57px] w-full items-center justify-center gap-2 rounded-[15px] border-0 bg-[#909597] text-[20px] font-medium text-[#F5F5F5]"
            >
              <img alt="" className="size-[18px]" src={detailCallPhoneIcon} />
              {t('applications.call')}
            </button>
          ) : showOfferActions ? (
            <div className="grid h-[57px] grid-cols-2 gap-2">
              <button
                className="rounded-[15px] border-0 bg-[#B8EBDD] text-[20px] font-medium text-[#006E59] disabled:opacity-60"
                disabled={isOfferActionPending}
                type="button"
                onClick={onDeclineOffer}
              >
                {t('common.decline')}
              </button>
              <button
                className="rounded-[15px] border-0 bg-[#00B894] text-[20px] font-medium text-[#F5F5F5] disabled:opacity-60"
                disabled={isOfferActionPending}
                type="button"
                onClick={onAcceptOffer}
              >
                {t('common.accept')}
              </button>
            </div>
          ) : (
            <button
              className="h-[57px] w-full rounded-[15px] border-0 bg-[#00B894] text-[#F5F5F5] disabled:cursor-default disabled:bg-[#909597]"
              disabled={isApplication || applicationStatusLabel !== null}
              type="button"
              onClick={() => onApply?.(job)}
            >
              <span className="text-[20px] leading-[1.5] font-medium">
                {applicationStatusLabel ?? t('common.apply')}
              </span>
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
