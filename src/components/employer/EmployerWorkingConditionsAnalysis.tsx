import { useTranslation } from 'react-i18next';
import type {
  WorkingConditions,
  WorkingPeriodLimit,
} from '../../types/studentWorkingConditions';

function AnalysisRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[140px_minmax(0,1fr)] gap-4 border-b border-[#e1e2e4] py-3 last:border-b-0">
      <dt className="text-sm font-medium text-[#70737c]">{label}</dt>
      <dd className="min-w-0 text-base font-medium break-words text-[#171719]">
        {value}
      </dd>
    </div>
  );
}

export default function EmployerWorkingConditionsAnalysis({
  conditions,
}: {
  conditions: WorkingConditions;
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

  return (
    <section role="tabpanel" className="mt-6 space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-6 py-5 shadow-[0_2px_8px_-2px_rgba(23,23,25,0.1),0_1px_2px_rgba(23,23,25,0.06)]">
          <h3 className="text-xl font-semibold text-[#171719]">
            {t('employerWorkingConditions.basicInformation')}
          </h3>
          <dl className="mt-2">
            {(
              [
                ['visa', basic.visaCode],
                ['studyProgram', basic.studyProgram],
                ['gradeLevel', String(basic.gradeLevel)],
                ['university', university],
                [
                  'topik',
                  basic.topikLevel == null
                    ? unavailable
                    : String(basic.topikLevel),
                ],
                [
                  'gpa',
                  basic.previousSemesterGpa == null
                    ? unavailable
                    : String(basic.previousSemesterGpa),
                ],
              ] as const
            ).map(([key, value]) => (
              <AnalysisRow
                key={key}
                label={t(`employerWorkingConditions.${key}`)}
                value={value}
              />
            ))}
          </dl>
        </section>
        <section className="rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-6 py-5 shadow-[0_2px_8px_-2px_rgba(23,23,25,0.1),0_1px_2px_rgba(23,23,25,0.06)]">
          <h3 className="text-xl font-semibold text-[#171719]">
            {t('employerWorkingConditions.hours')}
          </h3>
          <dl className="mt-2">
            <AnalysisRow
              label={t('employerWorkingConditions.termWeekdays')}
              value={formatLimit(estimate.termWeekdays)}
            />
            <AnalysisRow
              label={t('employerWorkingConditions.weekendsAndHolidays')}
              value={formatLimit(estimate.weekendsAndHolidays)}
            />
            <AnalysisRow
              label={t('employerWorkingConditions.vacations')}
              value={formatLimit(estimate.vacations)}
            />
            <AnalysisRow
              label={t('employerWorkingConditions.calculatedOn')}
              value={conditions.calculatedOn}
            />
            <AnalysisRow
              label={t('employerWorkingConditions.accreditationEffectiveFrom')}
              value={conditions.accreditationEffectiveFrom}
            />
          </dl>
        </section>
      </div>
      <p className="rounded-xl bg-[#e8f7f3] px-6 py-4 text-sm leading-6 whitespace-pre-wrap text-[#2e6c5a]">
        {conditions.notice}
      </p>
    </section>
  );
}
