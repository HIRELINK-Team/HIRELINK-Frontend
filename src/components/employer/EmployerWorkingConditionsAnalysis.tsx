import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import documentCheck from '../../assets/employer/analysis-document-check.svg';
import { formatApplicationDate } from '../../utils/application';
import { jobPostingWorkTimesToSchedule } from '../../utils/jobPosting';
import { getWeeklyTotalHours } from '../../utils/workSchedule';
import type { JobPostingWorkTime } from '../../types/jobPosting';
import type {
  WorkingConditions,
  WorkingPeriodLimit,
} from '../../types/studentWorkingConditions';

const COMPARISON_LABEL_GAP_PX = 8;

function ComparisonHoursLabels({
  progress,
  postingLabel,
  limitLabel,
}: {
  progress: number;
  postingLabel: string;
  limitLabel: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const postingRef = useRef<HTMLSpanElement>(null);
  const limitRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const posting = postingRef.current;
    const limit = limitRef.current;
    if (!container || !posting || !limit) return;
    let isActive = true;

    const measure = () => {
      if (!isActive || container.clientWidth <= 0) return;
      const width = container.clientWidth;
      const postingSize = posting.getBoundingClientRect();
      const limitSize = limit.getBoundingClientRect();
      const desiredLeft = (progress / 100) * width - postingSize.width / 2;
      const lastLeftBeforeLimit =
        width - limitSize.width - COMPARISON_LABEL_GAP_PX - postingSize.width;
      // A narrower card may not fit both labels on one line at all.
      const needsSecondRow = lastLeftBeforeLimit < 0;
      const maxLeft = needsSecondRow
        ? Math.max(0, width - postingSize.width)
        : lastLeftBeforeLimit;
      const top = needsSecondRow
        ? limitSize.height + COMPARISON_LABEL_GAP_PX
        : 0;

      posting.style.left = `${Math.max(0, Math.min(desiredLeft, maxLeft))}px`;
      posting.style.top = `${top}px`;
      container.style.height = `${Math.max(limitSize.height, top + postingSize.height)}px`;
    };

    measure();
    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(measure);
    observer?.observe(container);
    observer?.observe(posting);
    observer?.observe(limit);
    if (!observer) window.addEventListener('resize', measure);
    void document.fonts?.ready.then(measure);

    return () => {
      isActive = false;
      observer?.disconnect();
      if (!observer) window.removeEventListener('resize', measure);
    };
  }, [progress, postingLabel, limitLabel]);

  return (
    <div
      className="relative mt-2 min-h-[18px] text-sm leading-[1.25]"
      ref={containerRef}
    >
      <span
        className="absolute top-0 left-0 w-max max-w-full break-words font-medium text-[#1d1f20]"
        ref={postingRef}
      >
        {postingLabel}
      </span>
      <span
        className="absolute top-0 right-0 w-max max-w-full text-right break-words text-[#55595b]"
        ref={limitRef}
      >
        {limitLabel}
      </span>
    </div>
  );
}

export default function EmployerWorkingConditionsAnalysis({
  conditions,
  workTimes,
}: {
  conditions: WorkingConditions;
  workTimes: JobPostingWorkTime[];
}) {
  const { t } = useTranslation();
  const { basicInformation: basic, estimate } = conditions;
  const unavailable = t('employerWorkingConditions.unavailable');
  const formatLimit = (limit: WorkingPeriodLimit) => {
    switch (limit.type) {
      case 'WEEKDAY_LIMIT':
        return limit.hours == null
          ? unavailable
          : t('employerWorkingConditions.weeklyHours', { hours: limit.hours });
      case 'SHARED_WEEKLY_LIMIT':
        return estimate.combinedWeeklyLimitHours == null
          ? unavailable
          : t('employerWorkingConditions.sharedWeeklyHours', {
              hours: estimate.combinedWeeklyLimitHours,
            });
      case 'NO_TIME_CAP':
        return t('employerWorkingConditions.noTimeCap');
    }
  };
  const weekdaysOnly = estimate.termWeekdays.type === 'WEEKDAY_LIMIT';
  const comparisonWorkTimes = weekdaysOnly
    ? workTimes.filter(
        (time) => time.dayOfWeek !== 'SAT' && time.dayOfWeek !== 'SUN',
      )
    : workTimes;
  const jobHours = workTimes.length
    ? getWeeklyTotalHours(jobPostingWorkTimesToSchedule(comparisonWorkTimes))
    : null;
  // Posting hours are compared with the server limit; no eligibility limit is recalculated.
  const comparisonLimit =
    estimate.termWeekdays.type === 'WEEKDAY_LIMIT'
      ? estimate.termWeekdays.hours
      : estimate.termWeekdays.type === 'SHARED_WEEKLY_LIMIT'
        ? estimate.combinedWeeklyLimitHours
        : null;
  const canCompare =
    jobHours !== null &&
    comparisonLimit !== null &&
    Number.isFinite(comparisonLimit) &&
    comparisonLimit >= 0;
  const progress = canCompare
    ? comparisonLimit === 0
      ? jobHours > 0
        ? 100
        : 0
      : Math.min((jobHours / comparisonLimit) * 100, 100)
    : 0;
  const documents = [
    {
      kind: 'registration',
      value: basic.visaCode.replace(/^([A-Za-z])-?(\d+)(?:-\d+)*$/, '$1-$2'),
      available: Boolean(basic.visaCode),
    },
    {
      kind: 'enrollment',
      value: `${basic.universityName} ${t('employerWorkingConditionsUi.grade', { grade: basic.gradeLevel })}`,
      available: Boolean(basic.universityName),
    },
    {
      kind: 'transcript',
      value:
        basic.previousSemesterGpa == null
          ? unavailable
          : t('employerWorkingConditionsUi.gpa', {
              gpa: basic.previousSemesterGpa,
            }),
      available: basic.previousSemesterGpa != null,
    },
    {
      kind: 'topik',
      value:
        basic.topikLevel == null
          ? unavailable
          : t('employerWorkingConditionsUi.topik', { level: basic.topikLevel }),
      available: basic.topikLevel != null,
    },
  ];
  const cardClass =
    'rounded-xl border border-[rgba(112,115,124,0.16)] bg-white shadow-[0_2px_8px_-2px_rgba(23,23,25,0.1),0_1px_2px_rgba(23,23,25,0.06)]';

  return (
    <section role="tabpanel" className="mt-6 space-y-4">
      <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.21fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <section>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h3 className="text-lg leading-[1.25] font-medium text-[#1d1f20]">
                {t('employerWorkingConditionsUi.availableHours')}
              </h3>
              <p className="text-xs leading-[1.25] text-[#707577]">
                {t('employerWorkingConditionsUi.permitNotice')}
              </p>
            </div>
            <dl className={`${cardClass} mt-[14px] space-y-1.5 p-5`}>
              {(
                [
                  ['termWeekdays', estimate.termWeekdays],
                  ['vacations', estimate.vacations],
                  ['weekendsAndHolidays', estimate.weekendsAndHolidays],
                ] as const
              ).map(([key, limit]) => (
                <div
                  key={key}
                  className="grid min-h-9 grid-cols-[110px_minmax(0,1fr)] items-center gap-3 rounded-xl border border-[rgba(112,115,124,0.16)] px-4 py-2 text-sm leading-[1.25] font-medium text-[#1d1f20]"
                >
                  <dt>{t(`employerWorkingConditions.${key}`)}</dt>
                  <dd>{formatLimit(limit)}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="flex flex-1 flex-col">
            <h3 className="text-lg leading-[1.25] font-medium text-[#1d1f20]">
              {t('employerWorkingConditionsUi.comparison')}
            </h3>
            <div
              className={`${cardClass} mt-[14px] flex flex-1 flex-col justify-center px-[22px] py-5`}
            >
              <div
                className="h-5 overflow-hidden rounded-md bg-[#e6e8e9]"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-md bg-[#52b596]"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <ComparisonHoursLabels
                progress={progress}
                postingLabel={
                  jobHours === null
                    ? unavailable
                    : t('employerWorkingConditionsUi.postingHours', {
                        hours: jobHours,
                      })
                }
                limitLabel={formatLimit(estimate.termWeekdays)}
              />
            </div>
          </section>
        </div>
        <section className="flex min-w-0 flex-col">
          <h3 className="text-lg leading-[1.25] font-medium text-[#1d1f20]">
            {t('employerWorkingConditionsUi.sourceDocuments')}
          </h3>
          <div className={`${cardClass} mt-[14px] flex-1 p-5`}>
            <ul className="space-y-2">
              {documents.map((document) => (
                <li
                  key={document.kind}
                  className="flex min-h-[53px] items-center justify-between gap-3 rounded-xl border border-[rgba(112,115,124,0.16)] px-5 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-base leading-5 font-medium text-[#1d1f20]">
                      {t(`employerStudentDocuments.kinds.${document.kind}`)}
                    </p>
                    <p className="mt-px break-words text-xs leading-[15px] font-medium text-[#707577]">
                      {document.value}
                    </p>
                  </div>
                  {document.available && (
                    <span
                      className="flex size-[18px] shrink-0 items-center justify-center"
                      aria-hidden="true"
                    >
                      <img src={documentCheck} alt="" />
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs leading-[1.25] text-[#55595b]">
              <p>{t('employerWorkingConditionsUi.sourceReference')}</p>
              <p className="ml-auto text-right">
                {t('employerWorkingConditionsUi.lastCheckedOn', {
                  date: formatApplicationDate(conditions.calculatedOn),
                })}
              </p>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
