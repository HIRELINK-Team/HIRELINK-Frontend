import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import backIcon from '../../assets/icons/student/matching/back.svg';
import { ApplicationFilterTabs } from '../../components/student/applications/ApplicationFilterTabs';
import { StudentApplicationCard } from '../../components/student/applications/StudentApplicationCard';
import { StudentApplicationsEmptyState } from '../../components/student/applications/StudentApplicationsEmptyState';
import { StudentBottomNavigation } from '../../components/student/navigation/StudentBottomNavigation';
import { STUDENT_APPLICATIONS_MOCK } from '../../mocks/studentApplications';
import type {
  StudentApplicationCardModel,
  StudentApplicationsFilter,
  StudentApplicationsScenario,
} from '../../types/studentApplication';
import type { StudentNavigationTab } from '../../types/studentHome';

type StudentApplicationsPageProps = {
  applications?: readonly StudentApplicationCardModel[];
  isBottomNavigationFixed?: boolean;
  isApplicationsLoading?: boolean;
  hasLoadError?: boolean;
  onRetry?: () => void;
  initialScenario?: StudentApplicationsScenario;
  onAcceptOffer?: (
    application: StudentApplicationCardModel,
  ) => boolean | Promise<boolean> | void;
  onBack?: () => void;
  onDeclineOffer?: (
    application: StudentApplicationCardModel,
  ) => boolean | Promise<boolean> | void;
  onDetailClick?: (
    application: StudentApplicationCardModel,
    filter: StudentApplicationsFilter,
  ) => void;
  onTabChange?: (tab: StudentNavigationTab) => void;
};

const SCENARIO_FILTER: Record<
  StudentApplicationsScenario,
  StudentApplicationsFilter
> = {
  all: 'reviewing',
  reviewing: 'reviewing',
  offer: 'offer',
  hired: 'hired',
  empty: 'reviewing',
};

function getApplicationsForFilter(
  applications: readonly StudentApplicationCardModel[],
  filter: StudentApplicationsFilter,
) {
  if (filter === 'all') {
    return applications.filter((application) =>
      ['REVIEWING', 'OFFER_WAITING', 'HIRED'].includes(application.status),
    );
  }

  if (filter === 'reviewing') {
    return applications.filter(
      (application) => application.status === 'REVIEWING',
    );
  }

  if (filter === 'offer') {
    return applications.filter(
      (application) => application.status === 'OFFER_WAITING',
    );
  }

  return applications.filter((application) => application.status === 'HIRED');
}

export default function StudentApplicationsPage({
  applications: applicationData = STUDENT_APPLICATIONS_MOCK,
  isBottomNavigationFixed = false,
  isApplicationsLoading = false,
  hasLoadError = false,
  onRetry,
  initialScenario = 'reviewing',
  onAcceptOffer,
  onBack,
  onDeclineOffer,
  onDetailClick,
  onTabChange,
}: StudentApplicationsPageProps) {
  const { t } = useTranslation();
  const [activeFilter, setActiveFilter] = useState<StudentApplicationsFilter>(
    SCENARIO_FILTER[initialScenario],
  );
  const [isEmptyScenario, setIsEmptyScenario] = useState(
    initialScenario === 'empty',
  );
  const [pendingOfferApplicationId, setPendingOfferApplicationId] = useState<
    string | null
  >(null);
  const applications = isEmptyScenario
    ? []
    : getApplicationsForFilter(applicationData, activeFilter);

  const handleFilterChange = (filter: StudentApplicationsFilter) => {
    setActiveFilter(filter);
    setIsEmptyScenario(false);
  };

  const handleAcceptOffer = async (
    application: StudentApplicationCardModel,
  ) => {
    if (pendingOfferApplicationId) return;

    setPendingOfferApplicationId(application.id);

    try {
      const didSucceed = await onAcceptOffer?.(application);

      if (didSucceed !== false) {
        setIsEmptyScenario(false);
      }
    } finally {
      setPendingOfferApplicationId(null);
    }
  };

  const handleDeclineOffer = async (
    application: StudentApplicationCardModel,
  ) => {
    if (pendingOfferApplicationId) return;

    setPendingOfferApplicationId(application.id);

    try {
      await onDeclineOffer?.(application);
    } finally {
      setPendingOfferApplicationId(null);
    }
  };

  return (
    <main className="relative mx-auto flex h-[844px] w-full max-w-[390px] flex-col overflow-hidden bg-[#F5F5F5] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#191F28]">
      <div className="relative min-h-0 flex-1 overflow-y-auto px-6 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          aria-label={t('common.back')}
          className="absolute top-[69px] left-[26px] flex h-4 w-2 items-center justify-center border-0 bg-transparent p-0"
          type="button"
          onClick={onBack}
        >
          <img alt="" className="block" src={backIcon} />
        </button>

        <h1 className="m-0 pt-[112px] text-[26px] leading-[1.5] font-semibold tracking-[-0.02em] text-[#191F28]">
          {t('applications.title')}
        </h1>
        <div className="mt-[15px]">
          <ApplicationFilterTabs
            activeFilter={activeFilter}
            onChange={handleFilterChange}
          />
        </div>

        {isApplicationsLoading && (
          <p role="status">{t('studentApiStatus.loading')}</p>
        )}
        {hasLoadError && (
          <div role="alert" className="mt-4 rounded-xl bg-white p-4 text-sm">
            {t('studentApiStatus.loadFailed')}{' '}
            <button type="button" className="underline" onClick={onRetry}>
              {t('studentApiStatus.retry')}
            </button>
          </div>
        )}
        {!isApplicationsLoading &&
        !hasLoadError &&
        (isEmptyScenario || applications.length === 0) ? (
          <StudentApplicationsEmptyState filter={activeFilter} />
        ) : (
          <section
            className="mt-[27px] space-y-[11px]"
            aria-label={t('applications.list')}
          >
            {applications.map((application) => (
              <StudentApplicationCard
                application={application}
                isOfferActionPending={
                  pendingOfferApplicationId === application.id
                }
                key={application.id}
                onAcceptOffer={handleAcceptOffer}
                onDeclineOffer={handleDeclineOffer}
                onDetailClick={(item) => onDetailClick?.(item, activeFilter)}
              />
            ))}
          </section>
        )}
      </div>
      <div className="relative h-[106px] shrink-0">
        <StudentBottomNavigation
          activeTab="applications"
          isFixed={isBottomNavigationFixed}
          onTabChange={onTabChange}
        />
      </div>
    </main>
  );
}
