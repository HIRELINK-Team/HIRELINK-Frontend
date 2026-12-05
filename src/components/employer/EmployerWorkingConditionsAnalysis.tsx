import { useTranslation } from 'react-i18next';
import documentCheck from '../../assets/employer/analysis-document-check.svg';
import { formatApplicationWorkTimes } from '../../utils/application';
import { jobPostingWorkTimesToSchedule } from '../../utils/jobPosting';
import { getWeeklyTotalHours } from '../../utils/workSchedule';
import type { JobPostingWorkTime } from '../../types/jobPosting';
import type {
  WorkingConditions,
  WorkingPeriodLimit,
} from '../../types/studentWorkingConditions';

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
  const university = basic.campusName?.trim()
    ? `${basic.universityName} (${basic.campusName})`
    : basic.universityName;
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
      value: basic.visaCode,
      available: Boolean(basic.visaCode),
    },
    {
      kind: 'enrollment',
      value: `${university} · ${t('employerWorkingConditionsUi.grade', { grade: basic.gradeLevel })} · ${basic.studyProgram}`,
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
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.21fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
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
          <section>
            <h3 className="text-lg leading-[1.25] font-medium text-[#1d1f20]">
              {t('employerWorkingConditionsUi.comparison')}
            </h3>
            <div className={`${cardClass} mt-[14px] px-[22px] py-5`}>
              <p className="mb-2 text-xs text-[#707577]">
                {t(
                  weekdaysOnly
                    ? 'employerWorkingConditionsUi.weekdayComparison'
                    : 'employerWorkingConditionsUi.weeklyComparison',
                )}
              </p>
              <div
                className="h-5 overflow-hidden rounded-md bg-[#e6e8e9]"
                aria-hidden="true"
              >
                <div
                  className={`h-full rounded-md ${canCompare && jobHours > comparisonLimit ? 'bg-[#e05260]' : 'bg-[#52b596]'}`}
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-2 flex flex-wrap items-start justify-between gap-2 text-sm leading-[1.25]">
                <span className="min-w-0 break-words text-[#1d1f20]">
                  {formatApplicationWorkTimes(workTimes)}
                </span>
                <span className="font-medium text-[#1d1f20]">
                  {jobHours === null
                    ? unavailable
                    : t('employerWorkingConditionsUi.postingHours', {
                        hours: jobHours,
                      })}
                </span>
                <span className="text-[#55595b]">
                  {formatLimit(estimate.termWeekdays)}
                </span>
              </div>
            </div>
          </section>
        </div>
        <section className="min-w-0">
          <h3 className="text-lg leading-[1.25] font-medium text-[#1d1f20]">
            {t('employerWorkingConditionsUi.sourceDocuments')}
          </h3>
          <div className={`${cardClass} mt-[14px] p-5`}>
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
            <dl className="mt-4 space-y-2 text-xs leading-[1.25] text-[#55595b]">
              <div className="flex flex-wrap justify-between gap-2">
                <dt>{t('employerWorkingConditions.calculatedOn')}</dt>
                <dd>{conditions.calculatedOn}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt>
                  {t('employerWorkingConditions.accreditationEffectiveFrom')}
                </dt>
                <dd>{conditions.accreditationEffectiveFrom}</dd>
              </div>
            </dl>
          </div>
        </section>
      </div>
      <p className="rounded-xl bg-[#e8f7f3] px-6 py-4 text-sm leading-6 whitespace-pre-wrap text-[#2e6c5a]">
        {conditions.notice}
      </p>
    </section>
  );
}
