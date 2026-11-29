import { useEffect, useState } from 'react';

import backIcon from '../../assets/icons/student/documents/back.svg';
import { useTranslation } from 'react-i18next';
import { mapStudentProfileResponseToValues } from '../../adapters/studentProfile';
import { StudentBottomNavigation } from '../../components/student/navigation/StudentBottomNavigation';
import type { StudentNavigationTab } from '../../types/studentHome';
import type { StudentProfileResponse } from '../../types/studentProfile';
import { getWorkingConditions } from '../../api/student/workingConditions';
import { getApiErrorResponse } from '../../api/errors';
import { IS_DEMO_MODE } from '../../config/demoMode';
import type {
  WorkingConditions,
  WorkingPeriodLimit,
} from '../../types/studentWorkingConditions';

type StudentWorkConditionPageProps = {
  onBack?: () => void;
  onTabChange?: (tab: StudentNavigationTab) => void;
  studentProfile?: StudentProfileResponse | null;
};

export default function StudentWorkConditionPage({
  onBack,
  onTabChange,
  studentProfile = null,
}: StudentWorkConditionPageProps) {
  const { t, i18n } = useTranslation();
  const [conditions, setConditions] = useState<WorkingConditions | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (IS_DEMO_MODE) return;
    let active = true;
    void getWorkingConditions()
      .then((result) => {
        if (active) setConditions(result);
      })
      .catch((reason: unknown) => {
        if (active)
          setError(
            getApiErrorResponse(reason)?.message ??
              (i18n.resolvedLanguage === 'en'
                ? 'Unable to load working conditions.'
                : '근무 가능 조건을 불러오지 못했어요.'),
          );
      });
    return () => {
      active = false;
    };
  }, [i18n.resolvedLanguage]);
  const formatLimit = (limit: WorkingPeriodLimit) => {
    if (limit.type === 'NO_TIME_CAP')
      return i18n.resolvedLanguage === 'en' ? 'No time cap' : '시간 상한 없음';
    if (limit.type === 'SHARED_WEEKLY_LIMIT') {
      const hours = conditions?.estimate.combinedWeeklyLimitHours;
      return hours == null
        ? '-'
        : i18n.resolvedLanguage === 'en'
          ? `${hours} hours/week combined`
          : `공통 주 ${hours}시간`;
    }
    return limit.hours == null
      ? '-'
      : i18n.resolvedLanguage === 'en'
        ? `${limit.hours} hours/week`
        : `주 ${limit.hours}시간`;
  };
  const profileValues = studentProfile
    ? mapStudentProfileResponseToValues(studentProfile)
    : undefined;
  const visaStatus = profileValues?.residence?.[0] ?? t('my.notRegistered');
  const topikLevel = profileValues?.language?.[0] ?? t('my.topikNotRegistered');

  return (
    <main className="relative mx-auto h-[914px] w-full max-w-[390px] overflow-hidden bg-[#F5F5F5] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#191F28]">
      <div className="h-full overflow-y-auto px-6 pt-[61px] pb-[126px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          aria-label={t('common.back')}
          className="grid size-8 -ml-[10px] place-items-center border-0 bg-transparent p-0"
          type="button"
          onClick={onBack}
        >
          <img alt="" className="h-4 w-2" src={backIcon} />
        </button>
        <h1 className="m-0 mt-2 text-[26px] leading-[1.5] font-semibold">
          {t('my.workCondition.title')}
        </h1>
        <p className="m-0 mt-[6px] text-[12px] leading-[1.5] text-[#909597]">
          {t('my.workCondition.disclaimer')}
        </p>

        <section className="mt-[28px] overflow-hidden rounded-[20px] bg-white shadow-[1px_1px_20px_rgba(0,0,0,0.04)]">
          <div className="px-[30px] pt-[19px] pb-[19px]">
            <h2 className="m-0 text-[15px] leading-[1.5] font-semibold">
              {t('my.workCondition.basic')}
            </h2>
            <InfoRow label={t('my.profile.visa')} value={visaStatus} />
            <InfoRow label={t('my.workCondition.koreanAbility')} value={topikLevel} />
          </div>
          <div className="mx-[30px] border-t border-[#E5E8EB]" />
          <div className="px-[30px] pt-[19px] pb-[19px]">
            <h2 className="m-0 text-[15px] leading-[1.5] font-semibold">
              {t('my.workCondition.hours')}
            </h2>
            <InfoRow
              label={t('my.workCondition.semester')}
              value={IS_DEMO_MODE ? t('my.workCondition.semesterValue') : conditions ? formatLimit(conditions.estimate.termWeekdays) : '-'}
            />
            <InfoRow
              label={t('my.workCondition.vacation')}
              value={IS_DEMO_MODE ? t('my.workCondition.conditional') : conditions ? formatLimit(conditions.estimate.vacations) : '-'}
            />
            <InfoRow
              label={t('my.workCondition.weekends')}
              value={IS_DEMO_MODE ? t('my.workCondition.conditional') : conditions ? formatLimit(conditions.estimate.weekendsAndHolidays) : '-'}
            />
            <p className="m-0 mt-[12px] text-[12px] leading-[1.5] text-[#8B95A1]">
              {conditions?.notice && i18n.resolvedLanguage !== 'en'
                ? conditions.notice
                : t('my.workCondition.hoursDisclaimer')}
            </p>
            {error ? (
              <p role="alert" className="mt-2 text-[12px] text-[#D13A3A]">
                {error}
              </p>
            ) : null}
          </div>
        </section>
      </div>

      <StudentBottomNavigation
        activeTab="my"
        bottomOffset={23}
        onTabChange={onTabChange}
      />
    </main>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="mt-[4px] grid grid-cols-[88px_1fr] text-[13px] leading-[1.5]">
      <span className="text-[#8B95A1]">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
