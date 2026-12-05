import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import {
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom';

import {
  getAccessToken,
  getAuthSessionVersion,
  invalidateAuthSession,
  setAccessToken,
  subscribeToAccessTokenChange,
} from './api/accessToken';
import { apiClient } from './api/client';
import { getOnboardingStatus } from './api/onboarding';
import { hasPendingEmployerSocialLogin } from './api/employerSocialAuth';
import {
  clearStudentSocialSignup,
  clearPendingStudentSocialLogin,
  getSocialAuthResult,
  getPendingStudentSocialProvider,
  getStudentSocialSignupTerms,
  hasPendingStudentSocialLogin,
  hasStudentSocialSignup,
  markStudentSocialSignup,
  prepareStudentSocialLogin,
  saveStudentSocialSignupTerms,
  startStudentSocialLogin,
} from './api/socialAuth';
import {
  clearTemporaryOnboardingDemo,
  hasTemporaryOnboardingDemo,
  isTemporaryOnboardingDemoAvailable,
  isTemporaryRegistrationDemoResponse,
  markTemporaryOnboardingDemo,
  prepareTemporaryOnboardingDemo,
  type TemporaryRegistrationDemoResponse,
} from './api/temporaryOnboardingDemo';
import { completeStudentOnboarding } from './api/student/onboarding';
import { getMyStudentApplications } from './api/student/applications';
import { withdrawStudent } from './api/student/withdrawal';
import {
  claimStayExpirationNotice,
  type StayExpirationNotice,
} from './api/student/studentRegistrationRenewal';
import LandingPage from './pages/LandingPage';
import {
  logoutStudent,
  refreshAccessToken,
  getMyTermAgreements,
  updateMyTermAgreements,
} from './api/student';
import { getApiErrorResponse } from './api/errors';
import {
  mapStudentSocialTermAgreements,
  mapStudentSocialTerms,
} from './adapters/socialTerms';
import {
  buildGeneralStudentAgreements,
  mapGeneralStudentTerms,
} from './adapters/studentTermAgreements';
import {
  hasUnrepresentableWorkTimes,
  mapIndustrySelectionToUpdateRequest,
  mapPriorityOrderToUpdateRequest,
  mapStudentMatchingPreferencesToUiState,
  mapWorkAvailabilityToUpdateRequest,
  mapWorkLocationToUpdateRequest,
} from './adapters/studentMatchingPreferences';
import {
  mapStudentApplicationDetailToCardModel,
  mapStudentEmploymentMatchToCardModel,
  mapStudentApplicationToCardModel,
} from './adapters/studentApplications';
import {
  mapStudentHomeSummary,
} from './adapters/studentHome';
import {
  mapStudentProfileResponseToValues,
  mapStudentProfileValuesToUpdateRequest,
} from './adapters/studentProfile';
import {
  mapStudentRecommendationToRecommendedJob,
  mergeRecommendationApplicationState,
} from './adapters/studentRecommendations';
import { mapStudentJobPostingToRecommendedJob } from './adapters/studentJobPostings';
import { resolveRecommendationHistory } from './utils/studentRecommendationHistory';
import { hasStudentMatchingDeadlineExpired } from './utils/studentMatchingDeadline';
import {
  replaceCompletedRecommendationSlot,
  replaceRecommendationSlots,
} from './utils/studentRecommendationSlots';
import {
  dismissRecommendationRefreshNotice,
  getRecommendationSnapshot,
  hasRecommendationRefreshNotice,
  markMatchingConditionsRefreshed,
  rememberRecommendationRefresh,
} from './utils/studentRecommendationRefresh';
import { getStudentMatchScore } from './utils/studentMatchScores';
import {
  getStayExpirationNoticeState,
  hasResidenceExpired,
} from './utils/studentResidence';
import StudentStayExpirationNoticePage from './pages/student/StudentStayExpirationNoticePage';
import { IS_DEMO_MODE } from './config/demoMode';
import { STUDENT_BASIC_DOCUMENTS } from './mocks/studentDocuments';
import { EmploymentPopups } from './components/student/notifications/EmploymentPopups';
import { StudentApiLoadState } from './components/student/StudentApiLoadState';
import { studentDataSource } from './services/studentDataSource';
import AuthProvider from './components/auth/AuthProvider';
import ProtectedRoute from './components/auth/ProtectedRoute';
import EmployerApplicantsProvider from './components/employer/EmployerApplicantsProvider';
import EmployerLayout from './components/employer/EmployerLayout';
import EmployerSmallScreenAccessNotice from './components/employer/EmployerSmallScreenAccessNotice';
import EmployerJobsProvider from './components/employer/EmployerJobsProvider';
import EmployerMatchesProvider from './components/employer/EmployerMatchesProvider';
import EmployerProfileProvider from './components/employer/EmployerProfileProvider';
import EmployerWorkplacesProvider from './components/employer/EmployerWorkplacesProvider';
import EmployerAccountSettingsPage from './pages/employer/EmployerAccountSettingsPage';
import EmployerApplicantDetailPage from './pages/employer/EmployerApplicantDetailPage';
import EmployerApplicantsPage from './pages/employer/EmployerApplicantsPage';
import EmployerDashboard from './pages/employer/EmployerDashboard';
import EmployerHiredStudentDetailPage from './pages/employer/EmployerHiredStudentDetailPage';
import EmployerHiredStudentsPage from './pages/employer/EmployerHiredStudentsPage';
import EmployerJobFormPage from './pages/employer/EmployerJobFormPage';
import EmployerJobDetailPage from './pages/employer/EmployerJobDetailPage';
import EmployerJobsPage from './pages/employer/EmployerJobsPage';
import EmployerLoginPage from './pages/employer/EmployerLoginPage';
import EmployerMyPage from './pages/employer/EmployerMyPage';
import EmployerNotificationsPage from './pages/employer/EmployerNotificationsPage';
import EmployerOnboardingPage from './pages/employer/EmployerOnboardingPage';
import EmployerSocialAuthCallbackPage from './pages/employer/EmployerSocialAuthCallbackPage';
import EmployerSocialSignupPage from './pages/employer/EmployerSocialSignupPage';
import EmployerSettingsPage from './pages/employer/EmployerSettingsPage';
import { EmployerInquiryPage, EmployerWithdrawalPage, EmployerFaqPage } from './pages/employer/EmployerSettingsFlows';
import { EmployerTermsPage, EmployerTermDetailPage } from './pages/employer/EmployerTermsPage';
import StudentApplicationsPage from './pages/student/StudentApplicationsPage';
import StudentApplicationDetailPage from './pages/student/StudentApplicationDetailPage';
import StudentHiringCompletePage from './pages/student/StudentHiringCompletePage';
import StudentEntryOnboardingPage from './pages/student/StudentEntryOnboardingPage';
import StudentCustomerCenterPage from './pages/student/StudentCustomerCenterPage';
import StudentDeveloperInquiryPage from './pages/student/StudentDeveloperInquiryPage';
import StudentDocumentManagementPage from './pages/student/StudentDocumentManagementPage';
import type { StudentDocumentManagementView } from './pages/student/StudentDocumentManagementPage';
import StudentHomePage from './pages/student/StudentHomePage';
import StudentMatchingPage from './pages/student/StudentMatchingPage';
import i18n from './i18n';
import { getStudentHiringRestriction, type StudentHiringRestriction } from './utils/studentHiringRestriction';
import StudentMatchingConditionManagementPage from './pages/student/StudentMatchingConditionManagementPage';
import StudentMyPage from './pages/student/StudentMyPage';
import { useStudentMyDocumentStatus } from './hooks/useStudentMyDocumentStatus';
import StudentNotificationSettingsPage from './pages/student/StudentNotificationSettingsPage';
import StudentOnboardingPage, {
  type PhoneVerificationPreview,
} from './pages/student/StudentOnboardingPage';
import StudentSocialRegistrationPage from './pages/student/StudentSocialRegistrationPage';
import StudentProfileManagementPage, {
  type ProfileDetailView,
  type StudentProfileEditField,
  type StudentProfileValues,
} from './pages/student/StudentProfileManagementPage';
import StudentProfileEditPage from './pages/student/StudentProfileEditPage';
import StudentTermsPrivacyPage, { type TermsItemId } from './pages/student/StudentTermsPrivacyPage';
import StudentTermsAgreementPage, {
  StudentTermDetail,
  type DetailId,
  type StudentOnboardingTermAgreements,
} from './pages/student/StudentTermsAgreementPage';
import { LocationServiceTermsPage } from './components/student/onboarding/LocationServiceTermsPage';
import type { SocialSignupTerm } from './types/socialTerms';
import type { TermOverview } from './types/termAgreement';
import StudentWorkConditionPage from './pages/student/StudentWorkConditionPage';
import StudentWithdrawalPage from './pages/student/StudentWithdrawalPage';
import { formatWorkAvailabilityRanges } from './utils/formatWorkAvailability';
import StudentMatchingConditionIndustryPage from './pages/student/StudentMatchingConditionIndustryPage';
import StudentMatchingConditionLocationPage from './pages/student/StudentMatchingConditionLocationPage';
import StudentMatchingConditionPriorityPage from './pages/student/StudentMatchingConditionPriorityPage';
import StudentMatchingConditionStartDatePage from './pages/student/StudentMatchingConditionStartDatePage';
import StudentMatchingConditionWorkTimePage from './pages/student/StudentMatchingConditionWorkTimePage';
import type { StudentNavigationTab } from './types/studentHome';
import type {
  AcceptStudentEmploymentOfferResponse,
  StudentApplication,
  StudentApplicationCardModel,
} from './types/studentApplication';
import type { StudentDocument } from './types/studentDocument';
import type { IndustryId } from './types/industry';
import type { MatchingPriorityId } from './types/matchingPriority';
import type { StudentMatchingPreferencesResponse } from './types/studentMatchingPreferences';
import type { StudentPreferredLocation } from './types/studentMatchingPreferences';
import type { RecommendedJob } from './types/studentMatching';
import type {
  StudentNotificationId,
  StudentNotificationSettings,
} from './types/studentNotification';
import type { StudentMyMenuId } from './types/studentMy';
import type { StudentEmploymentMatchResponse } from './types/studentMatch';
import type {
  StudentProfileCareerInput,
  StudentProfileResponse,
  StudentProfileUpdateResponse,
} from './types/studentProfile';
import type { StudentCareerResponse } from './types/experience';
import type { WorkAvailability } from './types/workAvailability';
import type { WorkLocation } from './types/workLocation';

const STUDENT_DOCUMENT_GUIDE_SESSION_STORAGE_KEY =
  'hirelink.student.documents.guideAcknowledged';
const STUDENT_DOCUMENT_COMPLETION_SESSION_STORAGE_KEY =
  'hirelink.student.documents.completion';
const STUDENT_DOCUMENT_REGISTRATION_DATES_SESSION_STORAGE_KEY =
  'hirelink.student.documents.registrationDates';
const PUBLIC_STUDENT_ROUTES = new Set([
  '/student',
  '/student/entry',
  '/student/login',
  '/student/signup',
  '/student/onboarding/terms',
]);

const STUDENT_TAB_ROUTES: Record<StudentNavigationTab, string> = {
  applications: '/student/applications',
  home: '/student/home',
  matching: '/student/matching',
  my: '/student/my',
};

type StudentDocumentFlowId =
  | 'alien-registration-card'
  | 'enrollment-certificate'
  | 'transcript'
  | 'topik-transcript';

type StudentDocumentRouteContext = {
  confirmGuide: () => void;
  documentCompletion: Record<StudentDocumentFlowId, boolean>;
  documentRegistrationDates: Partial<Record<StudentDocumentFlowId, string>>;
  completeDocument: (
    documentId: StudentDocumentFlowId,
    registeredAt: string,
  ) => void;
  registrationView: () => void;
  view: 'guide' | 'registration';
};

const INITIAL_DOCUMENT_COMPLETION: Record<StudentDocumentFlowId, boolean> = {
  'alien-registration-card':
    IS_DEMO_MODE &&
    STUDENT_BASIC_DOCUMENTS.some(
      (document) =>
        document.id === 'alien-registration-card' &&
        document.status === 'registered',
    ),
  'enrollment-certificate':
    IS_DEMO_MODE &&
    STUDENT_BASIC_DOCUMENTS.some(
      (document) =>
        document.id === 'enrollment-certificate' &&
        document.status === 'registered',
    ),
  'topik-transcript':
    IS_DEMO_MODE &&
    STUDENT_BASIC_DOCUMENTS.some(
      (document) =>
        document.id === 'topik-transcript' && document.status === 'registered',
    ),
  transcript:
    IS_DEMO_MODE &&
    STUDENT_BASIC_DOCUMENTS.some(
      (document) =>
        document.id === 'transcript' && document.status === 'registered',
    ),
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getStoredDocumentCompletion(): Record<StudentDocumentFlowId, boolean> {
  const storedValue = sessionStorage.getItem(
    STUDENT_DOCUMENT_COMPLETION_SESSION_STORAGE_KEY,
  );

  if (!storedValue) {
    return INITIAL_DOCUMENT_COMPLETION;
  }

  try {
    const parsedValue: unknown = JSON.parse(storedValue);

    if (!isRecord(parsedValue)) {
      return INITIAL_DOCUMENT_COMPLETION;
    }

    return {
      'alien-registration-card':
        parsedValue['alien-registration-card'] === true ||
        INITIAL_DOCUMENT_COMPLETION['alien-registration-card'],
      'enrollment-certificate':
        parsedValue['enrollment-certificate'] === true ||
        INITIAL_DOCUMENT_COMPLETION['enrollment-certificate'],
      'topik-transcript':
        parsedValue['topik-transcript'] === true ||
        INITIAL_DOCUMENT_COMPLETION['topik-transcript'],
      transcript:
        parsedValue.transcript === true || INITIAL_DOCUMENT_COMPLETION.transcript,
    };
  } catch {
    return INITIAL_DOCUMENT_COMPLETION;
  }
}

function getStoredDocumentRegistrationDates(): Partial<
  Record<StudentDocumentFlowId, string>
> {
  const storedValue = sessionStorage.getItem(
    STUDENT_DOCUMENT_REGISTRATION_DATES_SESSION_STORAGE_KEY,
  );

  if (!storedValue) {
    return {};
  }

  try {
    const parsedValue: unknown = JSON.parse(storedValue);

    if (!isRecord(parsedValue)) {
      return {};
    }

    return {
      'alien-registration-card':
        typeof parsedValue['alien-registration-card'] === 'string'
          ? parsedValue['alien-registration-card']
          : undefined,
      'enrollment-certificate':
        typeof parsedValue['enrollment-certificate'] === 'string'
          ? parsedValue['enrollment-certificate']
          : undefined,
      'topik-transcript':
        typeof parsedValue['topik-transcript'] === 'string'
          ? parsedValue['topik-transcript']
          : undefined,
      transcript:
        typeof parsedValue.transcript === 'string'
          ? parsedValue.transcript
          : undefined,
    };
  } catch {
    return {};
  }
}

type StudentApplicationsRouteContext = {
  applications: StudentApplicationCardModel[];
  applicationsError: boolean;
  retryApplications: () => void;
  acceptOffer: (
    offerId: number,
  ) => Promise<AcceptStudentEmploymentOfferResponse | null>;
  declineOffer: (
    offerId: number,
  ) => Promise<StudentApplicationCardModel[] | null>;
  isApplicationsLoading: boolean;
  syncApplicationDetail: (application: StudentApplicationCardModel) => void;
  withdrawApplication: (
    application: StudentApplicationCardModel,
  ) => Promise<boolean>;
};

type StudentProfileRouteContext = {
  careers: readonly StudentCareerResponse[];
  careerCount: number;
  isProfileLoading: boolean;
  isProfileUnavailable: boolean;
  profileValues: StudentProfileValues;
  preferredLocation: StudentPreferredLocation | null;
  saveCareers: (
    careers: readonly StudentProfileCareerInput[],
  ) => Promise<readonly StudentCareerResponse[] | null>;
  setPreferredLocation: (location: StudentPreferredLocation) => void;
  saveProfile: (
    view: ProfileDetailView,
    values: readonly string[],
  ) => Promise<boolean>;
};

function isStudentProfileResponse(
  value: unknown,
): value is StudentProfileResponse {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const profile = value as Record<string, unknown>;

  return (
    typeof profile.studentId === 'number' &&
    typeof profile.name === 'string' &&
    (typeof profile.email === 'string' || profile.email === null) &&
    typeof profile.phoneNumber === 'string' &&
    typeof profile.birthDate === 'string' &&
    typeof profile.nationality === 'string' &&
    typeof profile.currentRegion === 'string' &&
    typeof profile.koreanLevel === 'string' &&
    (typeof profile.visaCode === 'string' || profile.visaCode === null) &&
    (typeof profile.universityName === 'string' ||
      profile.universityName === null) &&
    (typeof profile.enrollmentStartDate === 'string' ||
      profile.enrollmentStartDate === null) &&
    (typeof profile.studyProgramId === 'number' ||
      profile.studyProgramId === null) &&
    (['ASSOCIATE', 'BACHELOR', 'MASTER', 'DOCTORATE', 'EXCHANGE'].includes(
      String(profile.studyProgram),
    ) ||
      profile.studyProgram === null) &&
    (typeof profile.gradeLevel === 'number' || profile.gradeLevel === null) &&
    (typeof profile.academicState === 'string' ||
      profile.academicState === null) &&
    (typeof profile.topikLevel === 'number' || profile.topikLevel === null) &&
    (typeof profile.stayStartDate === 'string' ||
      profile.stayStartDate === null) &&
    (typeof profile.stayExpirationDate === 'string' ||
      profile.stayExpirationDate === null) &&
    (typeof profile.profileImageUrl === 'string' ||
      profile.profileImageUrl === null) &&
    (typeof profile.hirelinkBadgeIssuedAt === 'string' ||
      profile.hirelinkBadgeIssuedAt === null) &&
    Array.isArray(profile.careers)
  );
}

function isStudentProfileUpdateResponse(
  value: unknown,
): value is StudentProfileUpdateResponse {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const profile = value as Record<string, unknown>;

  return (
    typeof profile.studentId === 'number' &&
    typeof profile.name === 'string' &&
    (typeof profile.email === 'string' || profile.email === null) &&
    typeof profile.phoneNumber === 'string' &&
    typeof profile.birthDate === 'string' &&
    typeof profile.nationality === 'string' &&
    typeof profile.currentRegion === 'string' &&
    typeof profile.koreanLevel === 'string' &&
    (typeof profile.visaCode === 'string' || profile.visaCode === null) &&
    (typeof profile.universityName === 'string' ||
      profile.universityName === null) &&
    (typeof profile.studyProgramId === 'number' ||
      profile.studyProgramId === null) &&
    (['ASSOCIATE', 'BACHELOR', 'MASTER', 'DOCTORATE', 'EXCHANGE'].includes(
      String(profile.studyProgram),
    ) ||
      profile.studyProgram === null) &&
    (typeof profile.gradeLevel === 'number' || profile.gradeLevel === null) &&
    (typeof profile.academicState === 'string' ||
      profile.academicState === null) &&
    (typeof profile.topikLevel === 'number' || profile.topikLevel === null) &&
    (typeof profile.stayExpirationDate === 'string' ||
      profile.stayExpirationDate === null) &&
    (typeof profile.hirelinkBadgeIssuedAt === 'string' ||
      profile.hirelinkBadgeIssuedAt === null)
  );
}

type StudentMatchingRouteContext = {
  isRecommendationsLoading: boolean;
  recommendationsError: boolean;
  hiringRestriction: StudentHiringRestriction | null;
  setHiringRestriction: (value: StudentHiringRestriction) => void;
  historyError: boolean;
  recommendations: RecommendedJob[];
  refreshRecommendations: (completedJobPostingId?: number) => Promise<boolean>;
  reloadRecommendations: () => Promise<boolean>;
  checkRecommendationUpdates: (applications: StudentApplication[]) => Promise<void>;
  isRefreshNoticeOpen: boolean;
  dismissRefreshNotice: () => void;
};

type StudentDocumentRouteConfig = {
  documentId: StudentDocumentFlowId;
  initialView: StudentDocumentManagementView;
};

const STUDENT_DOCUMENT_ROUTE_CONFIG: Record<
  StudentDocumentFlowId,
  StudentDocumentRouteConfig
> = {
  'alien-registration-card': {
    documentId: 'alien-registration-card',
    initialView: 'alien-information',
  },
  'enrollment-certificate': {
    documentId: 'enrollment-certificate',
    initialView: 'enrollment-information',
  },
  'topik-transcript': {
    documentId: 'topik-transcript',
    initialView: 'topik-information',
  },
  transcript: {
    documentId: 'transcript',
    initialView: 'transcript-information',
  },
};

type MatchingConditionRouteContext = {
  businessTypeFlexible: boolean;
  hasChanges: boolean;
  isMatchingPreferencesLoading: boolean;
  otherIndustry: string;
  priorityOrder: MatchingPriorityId[];
  selectedIndustries: IndustryId[];
  startDate: string;
  updatedSummaryIds: Set<MatchingConditionSummaryId>;
  workAvailability: WorkAvailability;
  workLocation: WorkLocation;
  setIndustry: (
    industries: IndustryId[],
    otherIndustry: string,
  ) => Promise<boolean>;
  savePriorityOrder: (priorityOrder?: MatchingPriorityId[]) => Promise<boolean>;
  markChangesApplied: () => void;
  isPriorityChanged: boolean;
  setPriorityOrder: (priorityOrder: MatchingPriorityId[]) => void;
  setStartDate: (date: string) => void;
  setWorkAvailability: (workAvailability: WorkAvailability) => Promise<boolean>;
  setWorkLocation: (workLocation: WorkLocation) => Promise<boolean>;
};

type MatchingConditionSummaryId =
  'industry' | 'location' | 'work-time' | 'start-date';

const DEFAULT_MATCHING_PRIORITY_ORDER: MatchingPriorityId[] = [
  'workTime', 'wage', 'distance', 'industry',
];

function normalizedPriorityOrder(priorityOrder: MatchingPriorityId[]) {
  return priorityOrder.length > 0 ? priorityOrder : DEFAULT_MATCHING_PRIORITY_ORDER;
}

const INITIAL_WORK_AVAILABILITY: WorkAvailability = {
  daytime: {
    mon: [],
    tue: [],
    wed: [],
    thu: [],
    fri: [],
    sat: [],
    sun: [],
  },
  nighttime: {
    mon: [],
    tue: [],
    wed: [],
    thu: [],
    fri: [],
    sat: [],
    sun: [],
  },
};

const INDUSTRY_SUMMARY_LABELS: Record<IndustryId, string> = {
  dutyFree: '면세점',
  foodCafe: '음식점·카페',
  internship: '인턴십',
  majorStudy: '전공·학업',
  officeTourism: '사무·행사·관광',
  other: '기타',
  retail: '매장·판매',
  translation: '통·번역',
};

function formatMatchingConditionIndustries(
  industries: readonly IndustryId[],
  otherIndustry: string,
  isFlexible: boolean,
) {
  if (isFlexible) return '상관없음';
  if (industries.length === 0) return '미입력';

  return industries
    .map((industry) =>
      industry === 'other' && otherIndustry
        ? otherIndustry
        : INDUSTRY_SUMMARY_LABELS[industry],
    )
    .join(', ');
}

function formatMatchingConditionStartDate(date: string) {
  return `${date.replaceAll('-', '.')}부터`;
}

function formatMatchingConditionWorkTime(workAvailability: WorkAvailability) {
  const rangeLabels = formatWorkAvailabilityRanges(workAvailability);

  return rangeLabels.length > 0 ? rangeLabels : ['선택한 근무시간 없음'];
}

function StudentSessionBootstrap() {
  const location = useLocation();
  const navigate = useNavigate();
  const [popupSession, setPopupSession] = useState(getAuthSessionVersion);
  const [isSessionRestored, setIsSessionRestored] = useState<boolean | null>(
    () => (IS_DEMO_MODE || getAccessToken() ? true : null),
  );

  useEffect(() => {
    const unsubscribe = subscribeToAccessTokenChange(() => {
      setPopupSession(getAuthSessionVersion());
    });
    return () => { unsubscribe(); };
  }, []);

  useEffect(() => {
    const interceptorId = apiClient.interceptors.response.use(
      undefined,
      (error: unknown) => {
        if (
          !location.pathname.startsWith('/student/onboarding') &&
          axios.isAxiosError(error) &&
          error.response?.status === 403 &&
          error.response.data?.code === 'ONBOARDING_REQUIRED' &&
          error.config?.url === '/students/me/profile'
        ) {
          navigate('/student/onboarding', { replace: true });
        }

        return Promise.reject(error);
      },
    );

    return () => apiClient.interceptors.response.eject(interceptorId);
  }, [location.pathname, navigate]);

  useEffect(() => {
    let isActive = true;

    if (IS_DEMO_MODE || getAccessToken()) {
      return () => {
        isActive = false;
      };
    }

    void refreshAccessToken()
      .then(() => {
        if (isActive) {
          setIsSessionRestored(true);
        }
      })
      .catch(() => {
        if (isActive) {
          setIsSessionRestored(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  if (isSessionRestored === null) {
    return null;
  }

  const isSocialPhoneStep =
    hasStudentSocialSignup() &&
    location.pathname === '/student/onboarding' &&
    typeof location.state === 'object' &&
    location.state !== null &&
    'initialStep' in location.state &&
    (location.state.initialStep === 'phone' ||
      location.state.initialStep === 'socialRegistration' ||
      location.state.initialStep === 'demoRegistration');
  if (
    hasStudentSocialSignup() &&
    location.pathname === '/student/onboarding' &&
    !isSocialPhoneStep
  ) {
    return <Navigate replace to="/student/onboarding/terms" />;
  }
  if (
    !isSessionRestored &&
    !getAccessToken() &&
    !PUBLIC_STUDENT_ROUTES.has(location.pathname) &&
    !isSocialPhoneStep
  ) {
    return (
      <Navigate
        replace
        state={{
          from: `${location.pathname}${location.search}${location.hash}`,
        }}
        to="/student/entry"
      />
    );
  }

  return (
    <>
      <Outlet />
      {(IS_DEMO_MODE || getAccessToken()) &&
        !PUBLIC_STUDENT_ROUTES.has(location.pathname) &&
        !location.pathname.startsWith('/student/onboarding') && (
          <EmploymentPopups
            key={popupSession}
            session={popupSession}
            reloadKey={location.pathname}
          />
        )}
    </>
  );
}

function StudentSplashRoute() {
  return <Navigate replace to="/student/entry" />;
}

function TemporaryStudentDemoRoute() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[390px] flex-col items-center justify-center gap-6 bg-[#F5F5F5] px-6">
      <p>Student onboarding demo</p>
      <button
        className="rounded-[15px] bg-[#00B894] px-6 py-4 text-white"
        type="button"
        onClick={() => {
          prepareStudentSocialLogin('google');
          markTemporaryOnboardingDemo();
          window.location.assign('/api/auth/social/demo/google');
        }}
      >
        Start Google demo
      </button>
    </main>
  );
}

function StudentSocialAuthCallback() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    let isActive = true;
    let tokenSetByCallback = false;
    const isDemoAttempt = hasTemporaryOnboardingDemo();

    const handleResult = async () => {
      try {
        await Promise.resolve();
        if (!isActive) return;
        const errorCode = new URLSearchParams(window.location.search).get(
          'error',
        );
        if (errorCode) throw new Error(errorCode);
        if (!hasPendingStudentSocialLogin())
          throw new Error('INVALID_SOCIAL_SESSION');
        const result = await getSocialAuthResult();
        if (!isActive) return;
        if (result.role !== 'STUDENT' || (result.status === 'LOGIN' && result.login && result.login.role !== 'STUDENT')) throw new Error('SOCIAL_ROLE_MISMATCH');
        if (result.status === 'SIGNUP_REQUIRED') {
          markStudentSocialSignup();
          clearPendingStudentSocialLogin();
          navigate('/student/onboarding/terms', {
            replace: true,
            state: { fromStudentEntry: true },
          });
        } else if (
          result.status === 'LOGIN' &&
          result.login?.role === 'STUDENT' &&
          result.login.accessToken
        ) {
          clearTemporaryOnboardingDemo();
          setAccessToken(result.login.accessToken);
          tokenSetByCallback = true;
          const onboarding = await getOnboardingStatus();
          if (!isActive) return;
          if (onboarding.role !== 'STUDENT')
            throw new Error('SOCIAL_ROLE_MISMATCH');
          if (
            onboarding.status === 'REQUIRED' &&
            onboarding.nextStep === 'BASIC_INFORMATION'
          ) {
            clearPendingStudentSocialLogin();
            navigate('/student/onboarding', {
              replace: true,
              state: { initialStep: 'birthYear' },
            });
          } else if (
            onboarding.status === 'COMPLETED' &&
            onboarding.nextStep === 'NONE'
          ) {
            clearPendingStudentSocialLogin();
            navigate('/student/home', { replace: true });
          } else if (
            onboarding.status === 'NOT_APPLICABLE' &&
            onboarding.nextStep === 'EXISTING_FLOW'
          ) {
            try {
              await studentDataSource.getProfile();
              if (!isActive) return;
              clearPendingStudentSocialLogin();
              navigate('/student/home', { replace: true });
            } catch (error) {
              if (!axios.isAxiosError(error) || error.response?.status !== 404)
                throw error;
              if (!isActive) return;
              clearPendingStudentSocialLogin();
              navigate('/student/onboarding', { replace: true });
            }
          } else {
            throw new Error('INVALID_ONBOARDING_STATUS');
          }
        } else {
          throw new Error('INVALID_SOCIAL_AUTH_RESULT');
        }
      } catch (error) {
        if (!isActive) return;
        const provider = getPendingStudentSocialProvider();
        const wasDemo = isDemoAttempt;
        const apiCode = getApiErrorResponse(error)?.code;
        const rawCode = axios.isAxiosError(error) && typeof error.response?.data?.code === 'string'
          ? error.response.data.code : undefined;
        const code = apiCode ?? rawCode ?? (error instanceof Error ? error.message : '');
        if (code === 'SOCIAL_ROLE_MISMATCH' && tokenSetByCallback) invalidateAuthSession();
        clearPendingStudentSocialLogin();
        clearTemporaryOnboardingDemo();
        window.alert(
          code === 'SOCIAL_ROLE_MISMATCH'
            ? t(provider === 'google' || wasDemo ? 'studentSocialAuth.googleRoleMismatch' : 'studentSocialAuth.roleMismatch')
            : code === 'WITHDRAWN_ACCOUNT'
              ? t('studentSocialAuth.withdrawn')
              : t('studentSocialAuth.failed'),
        );
        navigate(wasDemo ? '/student/demo/onboarding' : '/student/entry', { replace: true });
      }
    };

    void handleResult();
    return () => {
      isActive = false;
    };
  }, [navigate, t]);

  return <div aria-busy="true" />;
}

function StudentEntryRoute() {
  const location = useLocation();
  return (
    <StudentEntryOnboardingPage
      initialStep={
        location.state?.initialStep === 'socialLogin' ? 'socialLogin' : 'start'
      }
      onStart={startStudentSocialLogin}
    />
  );
}

function StudentTermsAgreementRoute() {
  const navigate = useNavigate();
  const [isSocialSignup] = useState(hasStudentSocialSignup);
  const [socialTerms, setSocialTerms] = useState<SocialSignupTerm[] | null>(
    null,
  );
  const [generalTerms, setGeneralTerms] = useState<TermOverview[] | null>(null);
  const [termsLoadError, setTermsLoadError] = useState(false);
  const [termsLoadAttempt, setTermsLoadAttempt] = useState(0);
  const isSocialSignupPending = useRef(false);
  const isActive = useRef(false);

  useEffect(() => {
    isActive.current = true;
    return () => {
      isActive.current = false;
    };
  }, []);

  const handleSocialSessionError = useCallback(
    (error: unknown) => {
      const apiError = getApiErrorResponse(error);
      if (
        apiError?.code !== 'INVALID_SOCIAL_SESSION' &&
        apiError?.code !== 'SOCIAL_ACCOUNT_ALREADY_REGISTERED'
      ) {
        return false;
      }
      clearStudentSocialSignup();
      clearTemporaryOnboardingDemo();
      window.alert(
        apiError.message ||
          (apiError.code === 'SOCIAL_ACCOUNT_ALREADY_REGISTERED'
            ? '이미 가입된 계정이에요. 다시 로그인해 주세요.'
            : '가입 정보가 만료되었어요. 다시 로그인해 주세요.'),
      );
      navigate('/student/entry', { replace: true });
      return true;
    },
    [navigate],
  );

  useEffect(() => {
    if (!isSocialSignup && IS_DEMO_MODE) return;
    let isActive = true;
    const request = isSocialSignup
      ? getStudentSocialSignupTerms()
      : getMyTermAgreements();
    void request
      .then(({ terms }) => {
        if (isSocialSignup && !mapStudentSocialTerms(terms))
          throw new Error('Unsupported social terms');
        if (!isSocialSignup) mapGeneralStudentTerms(terms);
        if (isActive) {
          if (isSocialSignup) setSocialTerms(terms);
          else setGeneralTerms(terms);
          setTermsLoadError(false);
        }
      })
      .catch((error) => {
        if (!isActive) return;
        if (isSocialSignup && handleSocialSessionError(error)) return;
        setTermsLoadError(true);
      });
    return () => {
      isActive = false;
    };
  }, [isSocialSignup, termsLoadAttempt, handleSocialSessionError]);

  const mappedSocialTerms = socialTerms
    ? mapStudentSocialTerms(socialTerms)
    : null;
  if (
    (isSocialSignup && !mappedSocialTerms) ||
    (!isSocialSignup && !IS_DEMO_MODE && !generalTerms)
  ) {
    return termsLoadError ? (
      <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-center gap-4 bg-[#F5F5F5] px-6 text-center">
        <p>약관을 불러오지 못했어요. 다시 시도해 주세요.</p>
        <button
          type="button"
          onClick={() => {
            setTermsLoadError(false);
            setTermsLoadAttempt((attempt) => attempt + 1);
          }}
        >
          다시 시도
        </button>
        <button
          type="button"
          onClick={() => {
            clearStudentSocialSignup();
            navigate('/student/entry');
          }}
        >
          처음으로
        </button>
      </main>
    ) : (
      <div aria-busy="true" />
    );
  }

  const mappedGeneralTerms = generalTerms
    ? mapGeneralStudentTerms(generalTerms)
    : null;
  const mappedTerms = mappedSocialTerms ?? mappedGeneralTerms;
  const initialAgreements: StudentOnboardingTermAgreements | undefined =
    mappedTerms
      ? {
          serviceTerms: false,
          personalInformationCollection: false,
          thirdPartyProvision: false,
          uniqueIdentification: false,
          marketing: false,
          ...Object.fromEntries(
            mappedTerms.map((term) => [term.agreementId, term.isAgreed]),
          ),
        }
      : undefined;

  return (
    <StudentTermsAgreementPage
      availableAgreementIds={mappedTerms?.map((term) => term.agreementId)}
      requiredAgreementIds={mappedSocialTerms
        ?.filter((term) => term.isRequired)
        .map((term) => term.agreementId)}
      initialAgreements={initialAgreements}
      onBack={() => navigate('/student/entry')}
      onContinue={async (agreements) => {
        if (isSocialSignup && mappedSocialTerms) {
          if (isSocialSignupPending.current) return;
          isSocialSignupPending.current = true;
          try {
            const saved = await saveStudentSocialSignupTerms(
              mapStudentSocialTermAgreements(mappedSocialTerms, agreements),
            );
            if (!isActive.current) return;
            const savedTerms = mapStudentSocialTerms(saved.terms);
            if (!savedTerms) throw new Error('Unsupported social terms');
            const requiresRegistration = savedTerms.some(
              (term) =>
                term.agreementId === 'uniqueIdentification' && term.isRequired,
            );
            let demoRegistration: TemporaryRegistrationDemoResponse | undefined;
            try {
              const isDemoAvailable = await isTemporaryOnboardingDemoAvailable();
              if (!isActive.current) return;
              if (isDemoAvailable) {
                demoRegistration = await prepareTemporaryOnboardingDemo();
              }
              if (!isActive.current) return;
              clearTemporaryOnboardingDemo();
            } catch (error) {
              if (!isActive.current) return;
              if (getApiErrorResponse(error)?.code === 'DEMO_NOT_ALLOWED') {
                clearTemporaryOnboardingDemo();
              } else {
                throw error;
              }
            }
            navigate('/student/onboarding', {
              state: {
                initialStep:
                  demoRegistration ? 'demoRegistration' : requiresRegistration
                    ? 'socialRegistration'
                    : 'phone',
                demoRegistration,
              },
            });
            return;
          } catch (error) {
            if (!isActive.current) return;
            isSocialSignupPending.current = false;
            if (handleSocialSessionError(error)) return;
            const apiError = getApiErrorResponse(error);
            if (apiError?.code === 'REQUIRED_TERMS_NOT_AGREED') {
              throw new Error(
                'Please agree to all required terms and try again.',
                { cause: error },
              );
            }
            if (apiError?.code === 'INVALID_CSRF_TOKEN') {
              throw new Error(
                'Security verification failed. Please try again.',
                { cause: error },
              );
            }
            if (apiError?.code === 'REGISTRATION_VERIFICATION_UNAVAILABLE') {
              throw new Error(
                'Demo registration is unavailable. Please try again later.',
                {
                  cause: error,
                },
              );
            }
            if (apiError?.code === 'TERM_VERSION_MISMATCH') {
              throw new Error(
                '약관 버전이 변경되었어요. 다시 로그인해 약관을 확인해 주세요.',
                { cause: error },
              );
            }
            throw new Error(
              apiError?.message ||
                '약관 동의를 저장하지 못했어요. 잠시 후 다시 시도해주세요.',
              { cause: error },
            );
          }
        }
        if (!IS_DEMO_MODE) {
          if (!mappedGeneralTerms)
            throw new Error('약관 목록을 불러오지 못했어요.');
          await updateMyTermAgreements(
            buildGeneralStudentAgreements(mappedGeneralTerms, agreements),
          );
        }

        navigate('/student/onboarding');
      }}
    />
  );
}

type StudentOnboardingRouteProps = {
  initialStep?:
    | 'verification'
    | 'birthYear'
    | 'phone'
    | 'industrySelection'
    | 'workTimeSelection'
    | 'workLocationSelection'
    | 'matchingPriority';
  initialWorkRadiusOpen?: boolean;
  phoneVerificationPreview?: PhoneVerificationPreview;
};

function StudentOnboardingRoute({
  initialStep,
  initialWorkRadiusOpen,
  phoneVerificationPreview,
}: StudentOnboardingRouteProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const requestedInitialStep =
    typeof location.state === 'object' &&
    location.state !== null &&
    'initialStep' in location.state &&
    (location.state.initialStep === 'birthYear' ||
      (hasStudentSocialSignup() && location.state.initialStep === 'phone'))
      ? location.state.initialStep
      : undefined;
  const isSocialRegistration =
    hasStudentSocialSignup() &&
    typeof location.state === 'object' &&
    location.state !== null &&
    'initialStep' in location.state &&
    (location.state.initialStep === 'socialRegistration' ||
      location.state.initialStep === 'demoRegistration');
  const isDemoRegistrationStep =
    typeof location.state === 'object' &&
    location.state !== null &&
    location.state.initialStep === 'demoRegistration';
  const demoRegistration =
    isDemoRegistrationStep &&
    isTemporaryRegistrationDemoResponse(location.state.demoRegistration)
      ? location.state.demoRegistration
      : undefined;

  if (isDemoRegistrationStep && !hasStudentSocialSignup()) {
    return <Navigate replace to="/student/entry" />;
  }
  if (isDemoRegistrationStep && !demoRegistration) {
    return <Navigate replace to="/student/onboarding/terms" />;
  }
  if (
    hasStudentSocialSignup() &&
    !isSocialRegistration &&
    requestedInitialStep !== 'phone'
  ) {
    return <Navigate replace to="/student/onboarding/terms" />;
  }

  if (isSocialRegistration) {
    return (
      <StudentSocialRegistrationPage
        key={isDemoRegistrationStep ? 'demoRegistration' : 'socialRegistration'}
        demoResponse={demoRegistration}
        onBack={() => navigate('/student/onboarding/terms')}
        onComplete={() =>
          navigate('/student/onboarding', {
            replace: true,
            state: { initialStep: 'phone' },
          })
        }
        onSessionExpired={() => {
          clearStudentSocialSignup();
          navigate('/student/entry', { replace: true });
        }}
      />
    );
  }

  return (
    <StudentOnboardingPage
      key={initialStep ?? requestedInitialStep ?? 'default'}
      initialStep={initialStep ?? requestedInitialStep}
      initialWorkRadiusOpen={initialWorkRadiusOpen}
      isSocialSignup={
        hasStudentSocialSignup() && requestedInitialStep === 'phone'
      }
      onSocialRegistrationRequired={() =>
        navigate('/student/onboarding', {
          replace: true,
          state: { initialStep: 'socialRegistration' },
        })
      }
      onSocialSignupExpired={() => {
        clearStudentSocialSignup();
        navigate('/student/entry', { replace: true });
      }}
      onSocialSignupComplete={async (response) => {
        clearStudentSocialSignup();
        if (response.role !== 'STUDENT' || !response.accessToken) {
          window.alert(
            '유학생 계정 정보를 확인하지 못했어요. 다시 로그인해 주세요.',
          );
          navigate('/student/entry', { replace: true });
          return;
        }
        setAccessToken(response.accessToken);
        try {
          const onboarding = await getOnboardingStatus();
          if (onboarding.role !== 'STUDENT') throw new Error('Invalid role');
          if (
            onboarding.status === 'REQUIRED' &&
            onboarding.nextStep === 'BASIC_INFORMATION'
          ) {
            navigate('/student/onboarding', {
              replace: true,
              state: { initialStep: 'birthYear' },
            });
          } else if (
            onboarding.status === 'COMPLETED' &&
            onboarding.nextStep === 'NONE'
          ) {
            navigate('/student/home', { replace: true });
          } else if (
            onboarding.status === 'NOT_APPLICABLE' &&
            onboarding.nextStep === 'EXISTING_FLOW'
          ) {
            try {
              await studentDataSource.getProfile();
              navigate('/student/home', { replace: true });
            } catch (error) {
              if (!axios.isAxiosError(error) || error.response?.status !== 404)
                throw error;
              navigate('/student/onboarding', { replace: true });
            }
          } else {
            throw new Error('Invalid onboarding status');
          }
        } catch {
          window.alert(
            '계정은 생성되었지만 온보딩 상태를 확인하지 못했어요. 다시 로그인해 주세요.',
          );
          navigate('/student/entry', { replace: true });
        }
      }}
      onBack={() =>
        navigate(
          hasStudentSocialSignup()
            ? '/student/onboarding/terms'
            : '/student/entry',
        )
      }
      onComplete={async (requestBody) => {
        if (!IS_DEMO_MODE) {
          try {
            await completeStudentOnboarding(requestBody);
          } catch (error) {
            if (
              getApiErrorResponse(error)?.code !==
              'ONBOARDING_ALREADY_COMPLETED'
            ) {
              throw error;
            }
          }
        }
        navigate('/student/home', { replace: true });
      }}
      phoneVerificationPreview={phoneVerificationPreview}
    />
  );
}

let stayNoticeRequest: {
  session: number;
  generation: number;
  promise: Promise<StayExpirationNotice>;
} | null = null;
let pendingStayNotice: {
  session: number;
  notice: StayExpirationNotice;
} | null = null;
let completedNoticeSession: number | undefined;
let stayNoticeGeneration = 0;
function getStayNoticeOnce() {
  const session = getAuthSessionVersion();
  const generation = stayNoticeGeneration;
  if (pendingStayNotice?.session === session)
    return Promise.resolve(pendingStayNotice.notice);
  pendingStayNotice = null;
  if (completedNoticeSession === session)
    return Promise.resolve({ show: false });
  if (stayNoticeRequest?.session !== session)
    stayNoticeRequest = {
      session,
      generation,
      promise: claimStayExpirationNotice()
        .then((notice) => {
          if (
            getAuthSessionVersion() === session &&
            stayNoticeGeneration === generation
          )
            completedNoticeSession = session;
          if (
            notice.show === true &&
            getAuthSessionVersion() === session &&
            stayNoticeGeneration === generation
          )
            pendingStayNotice = { session, notice };
          return notice;
        })
        .finally(() => {
          if (
            stayNoticeRequest?.session === session &&
            stayNoticeRequest.generation === generation
          )
            stayNoticeRequest = null;
        }),
    };
  return stayNoticeRequest.promise;
}

type HomeResourceStatus = 'loading' | 'success' | 'error';
type HomeResourceName = 'profile' | 'recommendations' | 'preferences' | 'applications';

const homeResourceCache = new Map<string, unknown>();

function useHomeResource<T>(name: HomeResourceName, load: () => Promise<T>, session: number) {
  const cacheKey = `${session}:${name}`;
  const [data, setData] = useState<T | null>(() => (homeResourceCache.get(cacheKey) as T | undefined) ?? null);
  const [status, setStatus] = useState<HomeResourceStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void load().then((result) => {
      if (active && getAuthSessionVersion() === session) {
        homeResourceCache.set(cacheKey, result);
        setData(result);
        setStatus('success');
      }
    }).catch(() => {
      if (active && getAuthSessionVersion() === session) setStatus('error');
    });
    return () => { active = false; };
  }, [cacheKey, load, session, attempt]);
  const retry = () => {
    setStatus('loading');
    setAttempt((value) => value + 1);
  };
  return { data, status, retry };
}

const loadHomeRecommendations = () => studentDataSource.getRecommendations().catch((error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 404) return null;
  throw error;
});

function StudentHomeRoute() {
  const [session, setSession] = useState(getAuthSessionVersion);
  useEffect(() => {
    const unsubscribe = subscribeToAccessTokenChange(() => {
      homeResourceCache.clear();
      setSession(getAuthSessionVersion());
    });
    return () => { unsubscribe(); };
  }, []);
  return <StudentHomeContent key={session} session={session} />;
}

function StudentHomeContent({ session }: { session: number }) {
  const navigate = useNavigate();
  const profile = useHomeResource('profile', studentDataSource.getProfile, session);
  const preferences = useHomeResource('preferences', studentDataSource.getMatchingPreferences, session);
  const recommendations = useHomeResource('recommendations', loadHomeRecommendations, session);
  const applications = useHomeResource('applications', studentDataSource.getApplications, session);
  const homeSummary = mapStudentHomeSummary({
    profile: profile.data,
    matchingPreferences: preferences.data,
    recommendations: recommendations.data,
    applications: applications.data?.applications ?? null,
  });
  const resources: Record<HomeResourceName, { status: HomeResourceStatus; retry: () => void }> = {
    profile, preferences, recommendations, applications,
  };
  const [stayNotice, setStayNotice] = useState<StayExpirationNotice | null>(
    null,
  );
  const [noticeSession, setNoticeSession] = useState(getAuthSessionVersion);

  useEffect(() => {
    if (IS_DEMO_MODE || profile.status !== 'success' || !profile.data) return;
    let active = true;
    const session = getAuthSessionVersion();
    const unsubscribe = subscribeToAccessTokenChange(() => {
      active = false;
      pendingStayNotice = null;
      stayNoticeRequest = null;
      completedNoticeSession = undefined;
      setStayNotice(null);
      setNoticeSession(getAuthSessionVersion());
    });
    if (getAccessToken())
      void getStayNoticeOnce()
        .then((notice) => {
          if (
            active &&
            getAuthSessionVersion() === session &&
            notice.show === true
          )
            setStayNotice(notice);
        })
        .catch(() => {});
    return () => {
      active = false;
      unsubscribe();
    };
  }, [noticeSession, profile.status, profile.data]);

  const handleDismissStayNotice = () => {
    pendingStayNotice = null;
    setStayNotice(null);
  };
  const noticeState = getStayExpirationNoticeState(stayNotice);
  if (
    noticeState &&
    profile.status === 'success' &&
    profile.data?.stayExpirationDate === noticeState.stayExpirationDate
  ) {
    return (
      <StudentStayExpirationNoticePage
        notice={noticeState}
        visaCode={profile.data.visaCode}
        onBack={handleDismissStayNotice}
        onUpdate={() => {
          handleDismissStayNotice();
          navigate('/student/my/documents/alien-registration');
        }}
        onInquiry={() => {
          handleDismissStayNotice();
          navigate('/student/my/customer-center/inquiry');
        }}
      />
    );
  }

  const handleTabChange = (tab: StudentNavigationTab) => {
    navigate(STUDENT_TAB_ROUTES[tab]);
  };

  return (
    <>
      <StudentHomePage
        homeSummary={homeSummary}
        homeResources={resources}
        hasApplications={applications.data !== null}
        hasProfile={profile.data !== null}
        isResidenceExpired={hasResidenceExpired(profile.data?.stayExpirationDate)}
        onMatchingClick={() => navigate('/student/matching')}
        onResidenceUpdate={() => navigate('/student/my/documents/alien-registration')}
        onTabChange={handleTabChange}
      />
    </>
  );
}

async function getCompleteApplicationHistory() {
  const [active, ended] = await Promise.all([
    studentDataSource.getApplications(),
    IS_DEMO_MODE ? studentDataSource.getApplications() : getMyStudentApplications({ status: 'ENDED' }),
  ]);
  const applications = [...active.applications, ...ended.applications];
  if (!applications.every((item) => Number.isSafeInteger(item.jobPostingId) && Number.isSafeInteger(item.applicationId) && ['WAITING_RESPONSE', 'OFFERED', 'COMPLETED', 'ENDED'].includes(item.status))) {
    throw new Error('Invalid application history');
  }
  return applications;
}

function StudentMatchingLayout() {
  const [recommendations, setRecommendations] = useState<RecommendedJob[]>([]);
  const [isRecommendationsLoading, setIsRecommendationsLoading] =
    useState(true);
  const [recommendationsError, setRecommendationsError] = useState(false);
  const [hiringRestriction, setHiringRestriction] = useState<StudentHiringRestriction | null>(null);
  const [historyError, setHistoryError] = useState(false);
  const initialRecommendationRequestRef = useRef<Promise<unknown> | null>(null);
  const recommendationRequestRef = useRef<Promise<void> | null>(null);
  const activeRef = useRef(true);
  const [isRefreshNoticeOpen, setIsRefreshNoticeOpen] = useState(() =>
    hasRecommendationRefreshNotice(getAuthSessionVersion()),
  );

  const loadRecommendations = useCallback(
    (
      completedJobPostingId?: number,
      activeApplications?: StudentApplication[],
    ) => {
      if (recommendationRequestRef.current)
        return recommendationRequestRef.current;
      const session = getAuthSessionVersion();
      const request = (async () => {
        let response = await studentDataSource.getRecommendations();
        if (!activeRef.current || getAuthSessionVersion() !== session) return;
        const previous = getRecommendationSnapshot(session);
        let jobs = response.recommendations.map((recommendation) =>
          mapStudentRecommendationToRecommendedJob(
            recommendation,
            response.generatedAt,
          ),
        );
        let history = activeApplications ?? [];
        let historyFailed = false;
        const incomingIds = new Set(jobs.map((job) => job.jobPostingId));
        const needsEndedHistory = [...(previous?.jobs ?? []), ...jobs].some(
          (job) =>
            !incomingIds.has(job.jobPostingId) ||
            job.applicationStatus === 'ENDED' ||
            ((job.applicationId != null ||
              job.applicationStatus === 'WAITING_RESPONSE' ||
              job.applicationStatus === 'OFFERED') &&
              activeApplications !== undefined &&
              !activeApplications.some(
                (application) => application.jobPostingId === job.jobPostingId,
              )),
        );
        try {
          if (
            jobs.some((job) => job.applicationStatus === undefined) ||
            (needsEndedHistory && activeApplications === undefined)
          )
            history = await getCompleteApplicationHistory();
          else if (needsEndedHistory) {
            const ended = IS_DEMO_MODE
              ? await studentDataSource.getApplications()
              : await getMyStudentApplications({ status: 'ENDED' });
            history = [...history, ...ended.applications];
          }
        } catch {
          historyFailed = true;
        }
        if (!activeRef.current || getAuthSessionVersion() !== session) return;
        const endedIds = new Set(
          history
            .filter((application) => application.status === 'ENDED')
            .map((application) => application.jobPostingId),
        );
        if (
          response.refreshRequired ||
          [
            ...jobs,
            ...(previous?.batchId === response.batchId
              ? previous.jobs
              : []
            ).filter((job) => !incomingIds.has(job.jobPostingId)),
          ].some((job) =>
            hasStudentMatchingDeadlineExpired(
              resolveRecommendationHistory(job, history),
              history.find(
                (application) => application.jobPostingId === job.jobPostingId,
              ),
            ),
          ) ||
          jobs.some(
            (job) =>
              job.applicationStatus === 'ENDED' ||
              (job.jobPostingId != null && endedIds.has(job.jobPostingId)),
          )
        ) {
          await studentDataSource.refreshRecommendations();
          response = await studentDataSource.getRecommendations();
          jobs = response.recommendations.map((recommendation) =>
            mapStudentRecommendationToRecommendedJob(
              recommendation,
              response.generatedAt,
            ),
          );
        }
        if (!activeRef.current || getAuthSessionVersion() !== session) return;
        // A new recommendation batch must not shorten an application/offer's own response window.
        for (const job of previous?.jobs ?? []) {
          const application = history.find(
            (item) =>
              item.jobPostingId === job.jobPostingId &&
              (item.status === 'WAITING_RESPONSE' || item.status === 'OFFERED'),
          );
          if (
            application &&
            !hasStudentMatchingDeadlineExpired(job, application) &&
            !jobs.some((incoming) => incoming.jobPostingId === job.jobPostingId)
          )
            jobs.push({
              ...job,
              applicationId: application.applicationId,
              applicationStatus: application.status,
            });
        }
        jobs = jobs
          .map((job) => resolveRecommendationHistory(job, history))
          .filter(
            (job) =>
              job.applicationStatus !== 'ENDED' &&
              job.applicationStatus !== 'COMPLETED' &&
              (job.jobPostingId == null || !endedIds.has(job.jobPostingId)) &&
              !hasStudentMatchingDeadlineExpired(
                job,
                history.find(
                  (application) =>
                    application.jobPostingId === job.jobPostingId,
                ),
              ),
          );
        const orderedJobs =
          completedJobPostingId === undefined
            ? replaceRecommendationSlots(previous?.jobs ?? [], jobs)
            : replaceCompletedRecommendationSlot(
                previous?.jobs ?? [],
                jobs,
                completedJobPostingId,
              );
        // Retain the latest applied state when returning from another student page.
        const snapshotJobs = orderedJobs.map((job) => {
          const application = history.find(
            (item) =>
              item.jobPostingId === job.jobPostingId && item.status !== 'ENDED',
          );
          return application
            ? {
                ...job,
                applicationId: application.applicationId,
                applicationStatus: application.status,
              }
            : job;
        });
        if (!historyFailed)
          setIsRefreshNoticeOpen(
            rememberRecommendationRefresh(
              session,
              response,
              snapshotJobs,
              history,
              completedJobPostingId !== undefined,
            ),
          );
        setRecommendations((current) =>
          JSON.stringify(current) === JSON.stringify(orderedJobs)
            ? current
            : orderedJobs,
        );
        setHistoryError(
          historyFailed ||
            jobs.some((job) => job.applicationStatus === undefined),
        );
        setRecommendationsError(false);
        setHiringRestriction(null);
      })().catch((error: unknown) => {
        const restriction = getStudentHiringRestriction(error);
        if (restriction && activeRef.current && getAuthSessionVersion() === session) setHiringRestriction(restriction);
        throw error;
      }).finally(() => {
        if (recommendationRequestRef.current === request)
          recommendationRequestRef.current = null;
      });
      recommendationRequestRef.current = request;
      return request;
    },
    [],
  );

  const checkRecommendationUpdates = useCallback(
    async (applications: StudentApplication[]) => {
      try {
        await loadRecommendations(undefined, applications);
      } catch (error) {
        if (activeRef.current && !getStudentHiringRestriction(error)) setRecommendationsError(true);
      }
    },
    [loadRecommendations],
  );

  useEffect(() => {
    let isActive = true;
    activeRef.current = true;

    const loadInitialRecommendations = async () => {
      try {
        await loadRecommendations();
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 404) {
          try {
            initialRecommendationRequestRef.current ??=
              studentDataSource.createRecommendations();
            await initialRecommendationRequestRef.current;
            if (isActive) await loadRecommendations();
          } catch (creationError) {
            initialRecommendationRequestRef.current = null;
            if (
              isActive &&
              axios.isAxiosError(creationError) &&
              creationError.response?.status === 409
            ) {
              try {
                await loadRecommendations();
                return;
              } catch (retryError) {
                if (getStudentHiringRestriction(retryError)) return;
                // A 409 can also mean required matching data is incomplete.
              }
            }
            const restriction = getStudentHiringRestriction(creationError);
            if (restriction && isActive) { setHiringRestriction(restriction); return; }
            if (isActive) {
              setRecommendationsError(true);
              window.alert(
                getApiErrorResponse(creationError)?.message ??
                  '추천 공고를 불러오지 못했어요. 다시 시도해 주세요.',
              );
            }
          }
          return;
        }

        if (getStudentHiringRestriction(error)) return;
        if (isActive) {
          setRecommendationsError(true);
          window.alert(
            getApiErrorResponse(error)?.message ??
              '추천 공고를 불러오지 못했어요. 다시 시도해 주세요.',
          );
        }
      } finally {
        if (isActive) {
          setIsRecommendationsLoading(false);
        }
      }
    };

    void loadInitialRecommendations();

    return () => {
      isActive = false;
      activeRef.current = false;
    };
  }, [loadRecommendations]);

  const refreshRecommendations = async (completedJobPostingId?: number) => {
    const session = getAuthSessionVersion();
    try {
      await recommendationRequestRef.current?.catch(() => {});
      if (!activeRef.current || getAuthSessionVersion() !== session)
        return false;
      await studentDataSource.refreshRecommendations();
      if (!activeRef.current || getAuthSessionVersion() !== session)
        return false;
      await loadRecommendations(completedJobPostingId);
      return true;
    } catch (error) {
      const restriction = getStudentHiringRestriction(error);
      if (restriction && activeRef.current && getAuthSessionVersion() === session) { setHiringRestriction(restriction); return false; }
      window.alert(
        getApiErrorResponse(error)?.message ??
          '추천 공고를 갱신하지 못했어요. 다시 시도해 주세요.',
      );
      return false;
    }
  };

  const reloadRecommendations = async () => {
    setIsRecommendationsLoading(true);
    try {
      try {
        await loadRecommendations();
      } catch (error) {
        if (!axios.isAxiosError(error) || error.response?.status !== 404)
          throw error;
        try {
          await studentDataSource.createRecommendations();
        } catch (creationError) {
          if (
            !axios.isAxiosError(creationError) ||
            creationError.response?.status !== 409
          )
            throw creationError;
        }
        await loadRecommendations();
      }
      return true;
    } catch (error) {
      const restriction = getStudentHiringRestriction(error);
      if (restriction) setHiringRestriction(restriction);
      else setRecommendationsError(true);
      return false;
    } finally {
      setIsRecommendationsLoading(false);
    }
  };

  return (
    <Outlet
      context={
        {
          isRecommendationsLoading,
          recommendationsError,
          hiringRestriction,
          setHiringRestriction,
          historyError,
          recommendations,
          refreshRecommendations,
          reloadRecommendations,
          checkRecommendationUpdates,
          isRefreshNoticeOpen,
          dismissRefreshNotice: () => {
            dismissRecommendationRefreshNotice(getAuthSessionVersion());
            setIsRefreshNoticeOpen(false);
          },
        } satisfies StudentMatchingRouteContext
      }
    />
  );
}

function StudentMatchingRoute() {
  const navigate = useNavigate();
  const [studentProfile, setStudentProfile] =
    useState<StudentProfileResponse | null>(null);
  const {
    isRecommendationsLoading,
    recommendationsError,
    hiringRestriction,
    setHiringRestriction,
    historyError,
    recommendations,
    refreshRecommendations,
    reloadRecommendations,
    checkRecommendationUpdates,
    isRefreshNoticeOpen,
    dismissRefreshNotice,
  } = useOutletContext<StudentMatchingRouteContext>();

  useEffect(() => {
    let isActive = true;

    void studentDataSource
      .getProfile()
      .then((profile) => {
        if (isActive && isStudentProfileResponse(profile)) {
          setStudentProfile(profile);
        }
      })
      .catch(() => {
        if (isActive) {
          setStudentProfile(null);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <StudentMatchingPage
      isRecommendationsLoading={isRecommendationsLoading}
      recommendationsError={recommendationsError}
      hiringRestriction={hiringRestriction}
      historyError={historyError}
      onRetryRecommendations={reloadRecommendations}
      isRefreshNoticeOpen={isRefreshNoticeOpen}
      onDismissRefreshNotice={dismissRefreshNotice}
      onApplicationsUpdated={checkRecommendationUpdates}
      onApplicationSubmit={async (job, desiredStartDate) => {
        if (
          job.recommendationId === undefined ||
          job.applicationStatus !== null || job.applicationId != null
        ) {
          return 'recommendation-conflict';
        }

        const latestRecommendation = recommendations.find(
          (recommendation) =>
            recommendation.recommendationId === job.recommendationId,
        );
        const latestRecommendationId = latestRecommendation?.recommendationId;
        if (
          latestRecommendationId === undefined ||
          latestRecommendation?.applicationStatus !== null || latestRecommendation?.applicationId != null
        ) {
          await reloadRecommendations();
          navigate('/student/matching');
          return 'recommendation-conflict';
        }

        try {
          if (latestRecommendation.requiresApplicationHistoryCheck) {
            const history = await getCompleteApplicationHistory();
            if (history.some((item) => item.jobPostingId === latestRecommendation.jobPostingId)) {
              await reloadRecommendations();
              return 'recommendation-conflict';
            }
          }
          return await studentDataSource.createApplication({
            desiredStartDate,
            recommendationId: latestRecommendationId,
          });
        } catch (error) {
          const restriction = getStudentHiringRestriction(error);
          if (restriction) { setHiringRestriction(restriction); return null; }
          if (axios.isAxiosError(error) && error.response?.status === 409) {
            const apiError = getApiErrorResponse(error);
            if (apiError?.code === 'APPLICATION_CAPACITY_EXCEEDED') {
              window.alert(apiError.message);
              return null;
            }

            if (apiError?.message) window.alert(apiError.message);

            await reloadRecommendations();
            navigate('/student/matching');
            return 'recommendation-conflict';
          }

          window.alert(
            getApiErrorResponse(error)?.message ??
              '지원에 실패했어요. 잠시 후 다시 시도해주세요.',
          );
          return null;
        }
      }}
      onBack={() => navigate('/student/home')}
      onOfferAction={async (offerId, action) => {
        try {
          if (action === 'accept') {
            return await studentDataSource.acceptEmploymentOffer(offerId);
          } else {
            return await studentDataSource.rejectEmploymentOffer(offerId);
          }
        } catch (error) {
          const restriction = getStudentHiringRestriction(error);
          if (restriction && action === 'accept') { setHiringRestriction(restriction); return null; }
          window.alert(
            getApiErrorResponse(error)?.message ??
              `채용 제안 ${action === 'accept' ? '수락' : '거절'}에 실패했어요. 다시 시도해 주세요.`,
          );
          return null;
        }
      }}
      onRecommendationDetailRequest={async (job) => {
        try {
          const recommendation = job.recommendationId === undefined ? job : mapStudentRecommendationToRecommendedJob(
            await studentDataSource.getRecommendation(job.recommendationId),
          );

          if (recommendation.jobPostingId === undefined) return null;

          const response = await studentDataSource.getJobPosting(
            recommendation.jobPostingId,
          );

          if (response.status !== 'RECRUITING' && job.applicationId == null) return null;

          return mapStudentJobPostingToRecommendedJob(
            mergeRecommendationApplicationState(recommendation, job),
            response,
          );
        } catch (error) {
          const restriction = getStudentHiringRestriction(error);
          if (restriction) { setHiringRestriction(restriction); return null; }
          if (axios.isAxiosError(error) && error.response?.status === 409) {
            await refreshRecommendations();
            navigate('/student/matching');
          } else {
            window.alert(
              getApiErrorResponse(error)?.message ??
                '추천 공고 상세를 불러오지 못했어요. 다시 시도해 주세요.',
            );
          }

          return null;
        }
      }}
      onRecommendationRefresh={refreshRecommendations}
      onResidenceUpdate={() =>
        navigate('/student/my/documents/alien-registration')
      }
      onTabChange={(tab) => navigate(STUDENT_TAB_ROUTES[tab])}
      recommendations={recommendations}
      studentProfile={studentProfile}
    />
  );
}

function StudentApplicationsLayout() {
  const [applications, setApplications] = useState<
    StudentApplicationCardModel[]
  >([]);
  const [isApplicationsLoading, setIsApplicationsLoading] = useState(true);
  const [applicationsError, setApplicationsError] = useState(false);
  const [applicationsAttempt, setApplicationsAttempt] = useState(0);

  const fetchApplications = useCallback(async () => {
    const [applicationsResponse, matchesResponse] = await Promise.all([
      studentDataSource.getApplications(),
      studentDataSource.getMatches(),
      studentDataSource.getRecommendations().catch(() => null),
    ]);
    const nonHiredApplications = applicationsResponse.applications
      .map((application) => mapStudentApplicationToCardModel(application, getStudentMatchScore(application.jobPostingId)))
      .filter(
        (application) =>
          application.status !== 'HIRED' ||
          !matchesResponse.matches.some(
            (match) => match.applicationId === application.applicationId,
          ),
      );

    return [
      ...nonHiredApplications,
      ...matchesResponse.matches.map((match) => {
        const card = mapStudentEmploymentMatchToCardModel(match, getStudentMatchScore(match.jobPostingId));
        const application = applicationsResponse.applications.find(
          (item) => item.applicationId === match.applicationId,
        );

        return {
          ...(application ? mapStudentApplicationToCardModel(application, getStudentMatchScore(application.jobPostingId)) : {}),
          ...card,
          job: {
            ...card.job,
            detail: {
              ...card.job.detail,
              comparisonTags: application?.recommendationReasons ?? [],
            },
          },
        };
      }),
    ];
  }, []);

  const refreshApplications = useCallback(async () => {
    try {
      const nextApplications = await fetchApplications();
      setApplications(nextApplications);
      setApplicationsError(false);
      return nextApplications;
    } catch (error) {
      setApplicationsError(true);
      throw error;
    }
  }, [fetchApplications]);

  useEffect(() => {
    let isActive = true;

    void fetchApplications()
      .then((nextApplications) => {
        if (isActive) {
          setApplications(nextApplications);
          setApplicationsError(false);
          setIsApplicationsLoading(false);
        }
      })
      .catch(() => {
        if (isActive) {
          setApplicationsError(true);
          setIsApplicationsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [fetchApplications, applicationsAttempt]);

  const withdrawApplication = async (
    application: StudentApplicationCardModel,
  ) => {
    if (
      application.applicationId === undefined ||
      application.apiStatus !== 'WAITING_RESPONSE'
    ) {
      return false;
    }

    try {
      await studentDataSource.withdrawApplication(application.applicationId);
      setApplications((current) => current.filter((item) => item.applicationId !== application.applicationId));
      await refreshApplications().catch(() => null);
      return true;
    } catch (error) {
      window.alert(
        getApiErrorResponse(error)?.message ??
          '지원 취소에 실패했어요. 다시 시도해 주세요.',
      );
      return false;
    }
  };

  const acceptOffer = async (offerId: number) => {
    try {
      const response = await studentDataSource.acceptEmploymentOffer(offerId);
      // A failed follow-up read must not turn a successful acceptance into a retry.
      await refreshApplications().catch(() => null);
      setApplications((currentApplications) =>
        currentApplications.map((application) =>
          application.applicationId === response.applicationId
            ? {
                ...application,
                apiStatus: response.applicationStatus,
                status: 'HIRED',
                offerId: response.offerId,
                offerStatus: response.offerStatus,
                matchId: response.employmentMatchId,
                respondedAt: response.respondedAt,
                startedAt: response.completedAt,
              }
            : application,
        ),
      );
      return response;
    } catch (error) {
      await refreshApplications().catch(() => null);
      const restriction = getStudentHiringRestriction(error);
      if (restriction) { window.alert(i18n.t(`studentHiringRestriction.${restriction}`)); return null; }
      window.alert(
        getApiErrorResponse(error)?.message ??
          '채용 제안 수락에 실패했어요. 다시 시도해 주세요.',
      );
      return null;
    }
  };

  const declineOffer = async (offerId: number) => {
    try {
      const response = await studentDataSource.rejectEmploymentOffer(offerId);
      const remainingApplications = applications.filter(
        (application) => application.applicationId !== response.applicationId,
      );
      setApplications(remainingApplications);
      return await refreshApplications().catch(() => remainingApplications);
    } catch (error) {
      await refreshApplications().catch(() => null);
      window.alert(
        getApiErrorResponse(error)?.message ??
          '채용 제안 거절에 실패했어요. 다시 시도해 주세요.',
      );
      return null;
    }
  };

  const syncApplicationDetail = useCallback(
    (applicationDetail: StudentApplicationCardModel) => {
      setApplications((currentApplications) =>
        currentApplications.map((application) =>
          application.id === applicationDetail.id
            ? applicationDetail
            : application,
        ),
      );
    },
    [],
  );

  return (
    <Outlet
      context={{
        acceptOffer,
        applications,
        applicationsError,
        retryApplications: () => { setIsApplicationsLoading(true); setApplicationsAttempt((value) => value + 1); },
        declineOffer,
        isApplicationsLoading,
        syncApplicationDetail,
        withdrawApplication,
      }}
    />
  );
}

function StudentApplicationsRoute() {
  const navigate = useNavigate();
  const location = useLocation();
  const { acceptOffer, applications, declineOffer, isApplicationsLoading, applicationsError, retryApplications } =
    useOutletContext<StudentApplicationsRouteContext>();

  return (
    <StudentApplicationsPage
      initialScenario={location.state?.filter ?? 'reviewing'}
      applications={applications}
      isApplicationsLoading={isApplicationsLoading}
      hasLoadError={applicationsError}
      onRetry={retryApplications}
      onAcceptOffer={async (application) => {
        if (application.offerId === null || application.offerId === undefined) {
          return false;
        }

        const response = await acceptOffer(application.offerId);
        if (response === null) return false;
        navigate(`hiring-complete/${response.employmentMatchId}`);
        return true;
      }}
      onBack={() => navigate('/student/home')}
      onDeclineOffer={async (application) => {
        if (application.offerId === null || application.offerId === undefined) {
          return false;
        }

        return (await declineOffer(application.offerId)) !== null;
      }}
      onDetailClick={(application, filter) => navigate(application.id, { state: { filter } })}
      onTabChange={(tab) => navigate(STUDENT_TAB_ROUTES[tab])}
    />
  );
}

function StudentApplicationDetailRouteBoundary() {
  const { applicationId } = useParams();
  return <StudentApplicationDetailRoute key={applicationId} />;
}

function StudentApplicationDetailRoute() {
  const navigate = useNavigate();
  const location = useLocation();
  const { applicationId } = useParams();
  const {
    applications,
    acceptOffer,
    declineOffer,
    syncApplicationDetail,
    withdrawApplication,
  } = useOutletContext<StudentApplicationsRouteContext>();
  const sourceApplication = applications.find((item) => item.id === applicationId);
  const [application, setApplication] =
    useState<StudentApplicationCardModel | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(true);
  const [detailError, setDetailError] = useState(false);
  const [detailAttempt, setDetailAttempt] = useState(0);
  const [contactPhone, setContactPhone] = useState<string | null>(null);
  const contactApplicationId = useRef<string | undefined>(undefined);
  const [isOfferActionPending, setIsOfferActionPending] = useState(false);
  const [isWithdrawalPending, setIsWithdrawalPending] = useState(false);
  const [currentTime, setCurrentTime] = useState<number | null>(null);

  useEffect(() => {
    const updateCurrentTime = () => {
      setCurrentTime(Date.now());
    };

    updateCurrentTime();
    const intervalId = window.setInterval(updateCurrentTime, 1_000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    if (!applicationId) return;

    let isActive = true;
    void studentDataSource
      .getApplication(applicationId)
      .then(async (response) => {
        if (!isActive) return;

        let mappedApplication =
          mapStudentApplicationDetailToCardModel(response, getStudentMatchScore(response.jobPostingId));
        mappedApplication.job.detail.metrics.push(
          ...mappedApplication.job.detail.tags.map((value, index) => ({ label: `근무${index + 1}`, value })),
        );
        if (sourceApplication) mappedApplication = {
          ...mappedApplication,
          job: {
            ...mappedApplication.job,
            matchRate: sourceApplication.job.matchRate,
            detail: {
              ...mappedApplication.job.detail,
              matchRate: sourceApplication.job.detail.matchRate,
              comparisonTags: sourceApplication.job.detail.comparisonTags,
            },
          },
        };
        let auxiliaryError = false;
        const [jobPosting, match] = await Promise.all([
          studentDataSource.getJobPosting(response.jobPostingId).catch(() => { auxiliaryError = true; return null; }),
          response.status === 'COMPLETED' && response.matchId != null
            ? studentDataSource.getMatch(response.matchId).catch(() => { auxiliaryError = true; return null; })
            : Promise.resolve(null),
        ]);
        if (!isActive) return;
        if (jobPosting) mappedApplication = {
          ...mappedApplication,
          job: mapStudentJobPostingToRecommendedJob(mappedApplication.job, jobPosting),
        };
        if (match) {
          const matchedApplication = mapStudentEmploymentMatchToCardModel(match, getStudentMatchScore(match.jobPostingId));
          mappedApplication = {
            ...mappedApplication,
            ...matchedApplication,
            job: {
              ...mappedApplication.job,
              companyName: matchedApplication.job.companyName,
              commuteAndWage: matchedApplication.job.commuteAndWage,
              role: matchedApplication.job.role,
              detail: {
                ...mappedApplication.job.detail,
                locationAndDistance:
                  matchedApplication.job.detail.locationAndDistance,
                metrics: matchedApplication.job.detail.metrics,
                tags: matchedApplication.job.detail.tags,
              },
            },
          };
        }
        if (match) {
          contactApplicationId.current = applicationId;
          setContactPhone(match.contact?.phoneNumber ?? null);
        } else if (!auxiliaryError || contactApplicationId.current !== applicationId) {
          contactApplicationId.current = applicationId;
          setContactPhone(null);
        }
        setApplication((previous) => auxiliaryError && previous?.id === applicationId ? previous : mappedApplication);
        setDetailError(auxiliaryError);
      })
      .catch(() => {
        if (!isActive) return;
        setDetailError(true);
      })
      .finally(() => {
        if (isActive) {
          setIsDetailLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [applicationId, sourceApplication, detailAttempt]);

  const retryDetail = () => { setIsDetailLoading(true); setDetailAttempt((value) => value + 1); };
  const currentApplication = application?.id === applicationId ? application : null;
  if (!currentApplication && isDetailLoading) return <StudentApiLoadState loading />;
  if (!currentApplication && detailError) return <StudentApiLoadState onRetry={retryDetail} />;

  if (!currentApplication) {
    return <Navigate replace to="/student/applications" />;
  }

  if (application !== currentApplication) return null;

  const responseDeadline = application.studentResponseDeadline;
  const canRespondToOffer =
    !detailError && application.apiStatus === 'OFFERED' &&
    application.offerStatus === 'PENDING' &&
    application.offerId !== null &&
    application.offerId !== undefined &&
    responseDeadline !== null &&
    responseDeadline !== undefined &&
    currentTime !== null &&
    new Date(responseDeadline).getTime() > currentTime;

  const handleOfferAction = async (action: 'accept' | 'decline') => {
    if (
      !canRespondToOffer ||
      isOfferActionPending ||
      responseDeadline === null ||
      responseDeadline === undefined ||
      new Date(responseDeadline).getTime() <= Date.now()
    ) {
      return;
    }

    const offerId = application.offerId;
    if (offerId === null || offerId === undefined) return;

    setIsOfferActionPending(true);

    try {
      if (action === 'accept') {
        const response = await acceptOffer(offerId);
        if (response !== null) {
          navigate(
            `/student/applications/hiring-complete/${response.employmentMatchId}`,
          );
        }
        return;
      }

      const nextApplications = await declineOffer(offerId);

      if (nextApplications === null) return;

      const updatedApplication = nextApplications.find(
        (candidate) => candidate.id === application.id,
      );

      if (updatedApplication) {
        setApplication(updatedApplication);
        syncApplicationDetail(updatedApplication);
      }

      navigate('/student/applications');
    } finally {
      setIsOfferActionPending(false);
    }
  };

  const canWithdraw =
    !detailError && application.apiStatus === 'WAITING_RESPONSE' &&
    application.applicationId !== undefined;

  const handleWithdraw = async () => {
    if (!canWithdraw || isWithdrawalPending) return;

    setIsWithdrawalPending(true);

    try {
      const didWithdraw = await withdrawApplication(application);

      if (didWithdraw) {
        navigate('/student/applications');
      }
    } finally {
      setIsWithdrawalPending(false);
    }
  };

  return (
    <>
    {detailError && <StudentApiLoadState onRetry={retryDetail} />}
    <StudentApplicationDetailPage
      application={application}
      contactPhone={contactPhone}
      isOfferActionPending={isOfferActionPending}
      onAcceptOffer={() => void handleOfferAction('accept')}
      onBack={() => {
        if (location.state?.fromCompletion && application.matchId != null) {
          navigate(`/student/applications/hiring-complete/${application.matchId}`);
        } else {
          navigate('/student/applications', { state: { filter: location.state?.filter ?? (application.status === 'HIRED' ? 'hired' : application.status === 'OFFER_WAITING' ? 'offer' : 'reviewing') } });
        }
      }}
      onDeclineOffer={() => void handleOfferAction('decline')}
      onWithdraw={() => void handleWithdraw()}
      showOfferActions={canRespondToOffer}
      showWithdrawAction={canWithdraw}
      isWithdrawalPending={isWithdrawalPending}
    />
    </>
  );
}

function StudentHiringCompleteRoute() {
  const navigate = useNavigate();
  const { matchId: matchIdParam } = useParams();
  const { applications, isApplicationsLoading } =
    useOutletContext<StudentApplicationsRouteContext>();
  const matchId = Number(matchIdParam);
  const cachedApplication = applications.find(
    (candidate) => candidate.matchId === matchId,
  );
  const [loadedMatchId, setLoadedMatchId] = useState<number | null>(null);
  const [loadedMatch, setLoadedMatch] =
    useState<StudentEmploymentMatchResponse | null>(null);
  const [matchError, setMatchError] = useState(false);
  const [matchAttempt, setMatchAttempt] = useState(0);
  const isMatchDetailLoading =
    Number.isFinite(matchId) && loadedMatchId !== matchId;

  useEffect(() => {
    if (!Number.isFinite(matchId)) return;

    let isActive = true;

    void studentDataSource
      .getMatch(matchId)
      .then((match) => {
        if (isActive) {
          setLoadedMatch(match);
          setMatchError(false);
        }
      })
      .catch(() => {
        if (isActive) setMatchError(true);
      })
      .finally(() => {
        if (isActive) {
          setLoadedMatchId(matchId);
        }
      });

    return () => {
      isActive = false;
    };
  }, [matchId, matchAttempt]);

  const match = loadedMatch?.matchId === matchId ? loadedMatch : null;
  const application =
    cachedApplication ??
    (match ? mapStudentEmploymentMatchToCardModel(match, getStudentMatchScore(match.jobPostingId)) : null);

  if ((isApplicationsLoading || isMatchDetailLoading) && !application) {
    return (
      <StudentApiLoadState loading />
    );
  }

  const retryMatch = () => { setLoadedMatchId(null); setMatchAttempt((value) => value + 1); };
  if (!application && matchError) return <StudentApiLoadState onRetry={retryMatch} />;
  if (!application || application.status !== 'HIRED') {
    return <Navigate replace to="/student/applications" />;
  }

  const matchContact = match?.contact;

  return (
    <>
    {matchError && <StudentApiLoadState onRetry={retryMatch} />}
    <StudentHiringCompletePage
      contactName={matchContact?.name ?? null}
      contactPhone={matchContact?.phoneNumber ?? null}
      isMatchDetailLoading={isMatchDetailLoading}
      job={application.job}
      onBack={() => navigate('/student/applications', { state: { filter: 'hired' } })}
      onDetailClick={() => navigate(`/student/applications/${application.id}`, { state: { filter: 'hired', fromCompletion: true } })}
      onViewApplications={() => navigate('/student/home')}
    />
    </>
  );
}

function StudentMyRoute() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const documentStatus = useStudentMyDocumentStatus(!IS_DEMO_MODE);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const isLogoutPending = useRef(false);
  const [studentProfile, setStudentProfile] =
    useState<StudentProfileResponse | null>(null);

  useEffect(() => {
    let isActive = true;

    void studentDataSource
      .getProfile()
      .then((profile) => {
        if (isActive && isStudentProfileResponse(profile)) {
          const demoDocumentsComplete =
            IS_DEMO_MODE &&
            Object.values(getStoredDocumentCompletion()).every(Boolean);
          setStudentProfile(
            demoDocumentsComplete && !profile.hirelinkBadgeIssuedAt
              ? { ...profile, hirelinkBadgeIssuedAt: new Date().toISOString() }
              : profile,
          );
        }
      })
      .catch(() => {
        if (isActive) setStudentProfile(null);
      });

    return () => {
      isActive = false;
    };
  }, []);

  const handleMenuClick = (menuId: StudentMyMenuId) => {
    const menuRoutes: Record<StudentMyMenuId, string> = {
      'customer-center': '/student/my/customer-center/inquiry',
      documents: '/student/my/documents',
      inquiry: '/student/my/customer-center',
      'matching-conditions': '/student/my/matching-condition',
      'personal-info': '/student/my/profile',
      terms: '/student/my/terms',
    };

    navigate(menuRoutes[menuId], {
      state: menuId === 'customer-center' ? { fromMy: true } : undefined,
    });
  };

  const handleLogout = async () => {
    if (isLogoutPending.current) return;
    isLogoutPending.current = true;
    setIsLoggingOut(true);
    setLogoutError('');
    try {
      if (!IS_DEMO_MODE) {
        const sessionVersion = getAuthSessionVersion();
        await logoutStudent();
        if (getAuthSessionVersion() !== sessionVersion + 1) {
          isLogoutPending.current = false;
          setIsLoggingOut(false);
          return;
        }
      }
      invalidateAuthSession();
      clearStudentSocialSignup();
      clearPendingStudentSocialLogin();
      clearTemporaryOnboardingDemo();
      navigate('/student/entry', {
        replace: true,
        state: { initialStep: 'socialLogin' },
      });
    } catch {
      setLogoutError(t('studentLogout.error'));
      isLogoutPending.current = false;
      setIsLoggingOut(false);
    }
  };

  return (
    <StudentMyPage
      isBottomNavigationFixed
      isLoggingOut={isLoggingOut}
      logoutError={logoutError}
      onLogoutClick={() => void handleLogout()}
      onMenuClick={handleMenuClick}
      onMatchingClick={() => navigate('/student/matching')}
      onNotificationClick={() => navigate('/student/my/notifications')}
      onProfileEditClick={() => navigate('/student/my/profile')}
      onSettingsClick={() => navigate('/student/my/notifications')}
      onTabChange={(tab) => navigate(STUDENT_TAB_ROUTES[tab])}
      onWorkConditionClick={() => navigate('/student/my/work-condition')}
      onWithdrawalClick={() => navigate('/student/my/withdrawal')}
      studentProfile={studentProfile}
      documentStatus={IS_DEMO_MODE ? undefined : documentStatus}
    />
  );
}

function StudentDocumentsLayout() {
  const [view, setView] = useState<'guide' | 'registration'>(() =>
    sessionStorage.getItem(STUDENT_DOCUMENT_GUIDE_SESSION_STORAGE_KEY) ===
    'true'
      ? 'registration'
      : 'guide',
  );
  const [documentCompletion, setDocumentCompletion] = useState<
    Record<StudentDocumentFlowId, boolean>
  >(getStoredDocumentCompletion);
  const [documentRegistrationDates, setDocumentRegistrationDates] = useState<
    Partial<Record<StudentDocumentFlowId, string>>
  >(getStoredDocumentRegistrationDates);

  return (
    <Outlet
      context={
        {
          confirmGuide: () => {
            sessionStorage.setItem(
              STUDENT_DOCUMENT_GUIDE_SESSION_STORAGE_KEY,
              'true',
            );
            setView('registration');
          },
          completeDocument: (documentId, registeredAt) => {
            setDocumentCompletion((currentCompletion) => ({
              ...currentCompletion,
              [documentId]: true,
            }));
            setDocumentRegistrationDates((currentDates) => ({
              ...currentDates,
              [documentId]: registeredAt,
            }));
            sessionStorage.setItem(
              STUDENT_DOCUMENT_COMPLETION_SESSION_STORAGE_KEY,
              JSON.stringify({
                ...documentCompletion,
                [documentId]: true,
              }),
            );
            sessionStorage.setItem(
              STUDENT_DOCUMENT_REGISTRATION_DATES_SESSION_STORAGE_KEY,
              JSON.stringify({
                ...documentRegistrationDates,
                [documentId]: registeredAt,
              }),
            );
          },
          documentCompletion,
          documentRegistrationDates,
          registrationView: () => setView('registration'),
          view,
        } satisfies StudentDocumentRouteContext
      }
    />
  );
}

function StudentDocumentsRoute() {
  const navigate = useNavigate();
  const {
    confirmGuide,
    documentCompletion,
    documentRegistrationDates,
    registrationView,
    view,
  } = useOutletContext<StudentDocumentRouteContext>();

  const handleDocumentClick = (document: StudentDocument) => {
    const documentRoutes: Partial<Record<StudentDocument['id'], string>> = {
      'alien-registration-card': 'alien-registration',
      'enrollment-certificate': 'enrollment',
      'topik-transcript': 'topik',
      transcript: 'transcript',
    };
    const documentRoute = documentRoutes[document.id];

    if (documentRoute) {
      registrationView();
      navigate(documentRoute);
    }
  };

  return (
    <StudentDocumentManagementPage
      documentCompletion={documentCompletion}
      documentRegistrationDates={documentRegistrationDates}
      initialView={view}
      onDocumentClick={handleDocumentClick}
      onExit={() => navigate('/student/my')}
      onGuideStart={confirmGuide}
      onTabChange={(tab) => navigate(STUDENT_TAB_ROUTES[tab])}
    />
  );
}

function StudentDocumentFlowRoute({
  documentId,
  initialView,
}: StudentDocumentRouteConfig) {
  const navigate = useNavigate();
  const {
    completeDocument,
    documentCompletion,
    documentRegistrationDates,
    registrationView,
  } = useOutletContext<StudentDocumentRouteContext>();

  const handleExit = () => navigate('/student/my/documents');

  return (
    <StudentDocumentManagementPage
      documentCompletion={documentCompletion}
      documentRegistrationDates={documentRegistrationDates}
      initialView={initialView}
      onDocumentComplete={(_, registeredAt) => {
        completeDocument(documentId, registeredAt);
        if (documentId === 'alien-registration-card') {
          homeResourceCache.delete(`${getAuthSessionVersion()}:profile`);
          stayNoticeGeneration += 1;
          pendingStayNotice = null;
          stayNoticeRequest = null;
          completedNoticeSession = undefined;
        }
      }}
      onBadgeConfirm={() => {
        registrationView();
        navigate('/student/my');
      }}
      onDocumentFlowExit={handleExit}
    />
  );
}

function StudentWorkConditionRoute() {
  const navigate = useNavigate();
  const [studentProfile, setStudentProfile] =
    useState<StudentProfileResponse | null>(null);

  useEffect(() => {
    let isActive = true;

    void studentDataSource
      .getProfile()
      .then((profile) => {
        if (isActive && isStudentProfileResponse(profile)) {
          setStudentProfile(profile);
        }
      })
      .catch(() => {
        if (isActive) {
          setStudentProfile(null);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <StudentWorkConditionPage
      onBack={() => navigate('/student/my')}
      onTabChange={(tab) => navigate(STUDENT_TAB_ROUTES[tab])}
      studentProfile={studentProfile}
    />
  );
}

function StudentWithdrawalRoute() {
  const navigate = useNavigate();
  return (
    <StudentWithdrawalPage
      onBack={() => navigate('/student/my')}
      onConfirm={async () => {
        if (IS_DEMO_MODE) throw new Error('Withdrawal unavailable in demo mode');
        const session = getAuthSessionVersion();
        await withdrawStudent();
        if (getAuthSessionVersion() !== session) return;
        try {
          clearStudentSocialSignup();
          clearPendingStudentSocialLogin();
          clearTemporaryOnboardingDemo();
          sessionStorage.removeItem(STUDENT_DOCUMENT_GUIDE_SESSION_STORAGE_KEY);
          sessionStorage.removeItem(STUDENT_DOCUMENT_COMPLETION_SESSION_STORAGE_KEY);
          sessionStorage.removeItem(STUDENT_DOCUMENT_REGISTRATION_DATES_SESSION_STORAGE_KEY);
        } finally {
          invalidateAuthSession();
          navigate('/student/entry', { replace: true });
        }
      }}
    />
  );
}

function StudentProfileLayout() {
  const navigate = useNavigate();
  const [studentProfile, setStudentProfile] =
    useState<StudentProfileResponse | null>(null);
  const [profileValues, setProfileValues] = useState<StudentProfileValues>({});
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const [isProfileUnavailable, setIsProfileUnavailable] = useState(false);
  const [preferredLocation, setPreferredLocation] =
    useState<StudentPreferredLocation | null>(null);

  useEffect(() => {
    let isActive = true;

    void studentDataSource
      .getProfile()
      .then((profile) => {
        if (!isStudentProfileResponse(profile)) {
          throw new Error('Invalid student profile response.');
        }

        if (isActive) {
          setStudentProfile(profile);
          setProfileValues(mapStudentProfileResponseToValues(profile));
          setIsProfileUnavailable(false);
        }
      })
      .catch(() => {
        if (isActive) {
          setStudentProfile(null);
          setProfileValues({});
          setIsProfileUnavailable(true);
        }
      })
      .finally(() => {
        if (isActive) {
          setIsProfileLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    void studentDataSource.getMatchingPreferences().then((preferences) => {
      if (isActive) setPreferredLocation(preferences.preferredLocation);
    });

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <Outlet
      context={
        {
          careers: studentProfile?.careers ?? [],
          careerCount: studentProfile?.careers.length ?? 0,
          isProfileLoading,
          isProfileUnavailable,
          profileValues,
          preferredLocation,
          saveCareers: async (careers) => {
            try {
              await studentDataSource.updateProfile({ careers: [...careers] });
            } catch (error) {
              window.alert(
                getApiErrorResponse(error)?.message ??
                  '경력 저장에 실패했어요. 다시 시도해 주세요.',
              );
              return null;
            }
            try {
              const profile = await studentDataSource.getProfile();
              if (!isStudentProfileResponse(profile))
                throw new Error('Invalid student profile response.');
              setStudentProfile(profile);
              setProfileValues(mapStudentProfileResponseToValues(profile));
              return profile.careers;
            } catch {
              window.alert(
                '경력은 저장되었지만 변경된 목록을 불러오지 못했어요. 화면을 다시 열어 확인해 주세요.',
              );
              setIsProfileUnavailable(true);
              navigate('/student/my/profile', { replace: true });
              return null;
            }
          },
          setPreferredLocation,
          saveProfile: async (view, values) => {
            if (!studentProfile) {
              window.alert('프로필 정보를 불러온 뒤 다시 시도해 주세요.');
              return false;
            }

            const mappingResult = mapStudentProfileValuesToUpdateRequest(
              view,
              values,
              studentProfile,
            );

            if (mappingResult.status === 'invalid') {
              window.alert('입력한 프로필 정보를 다시 확인해 주세요.');
              return false;
            }
            if (mappingResult.status === 'unsupported') {
              window.alert(
                '이 항목은 이 화면에서 수정할 수 없어요. 관련 서류 인증을 확인해 주세요.',
              );
              return false;
            }
            if (mappingResult.status === 'unchanged') return true;

            try {
              const updatedProfile = await studentDataSource.updateProfile(
                mappingResult.requestBody,
              );

              if (!isStudentProfileUpdateResponse(updatedProfile)) {
                window.alert(
                  '프로필 수정 결과를 확인하지 못했어요. 다시 시도해 주세요.',
                );
                return false;
              }

              const mergedProfile = { ...studentProfile, ...updatedProfile };

              setStudentProfile(mergedProfile);
              setProfileValues(
                mapStudentProfileResponseToValues(mergedProfile),
              );

              return true;
            } catch (error) {
              window.alert(
                getApiErrorResponse(error)?.message ??
                  '프로필 수정에 실패했어요. 다시 시도해 주세요.',
              );
              return false;
            }
          },
        } satisfies StudentProfileRouteContext
      }
    />
  );
}

function StudentProfileRoute() {
  const navigate = useNavigate();
  const {
    careerCount,
    isProfileLoading,
    isProfileUnavailable,
    preferredLocation,
    profileValues,
  } = useOutletContext<StudentProfileRouteContext>();

  return (
    <StudentProfileManagementPage
      onApply={() => navigate('/student/my')}
      onBack={() => navigate('/student/my')}
      onViewChange={(view) => navigate(`/student/my/profile/${view}`)}
      onEditField={(field) => navigate(`/student/my/profile/${field}`)}
      careerCount={careerCount}
      preferredRegion={preferredLocation?.locationName ?? '-'}
      profileValues={profileValues}
      isLoading={isProfileLoading}
      isProfileUnavailable={isProfileUnavailable}
    />
  );
}

function StudentProfileEditRoute({
  field,
}: {
  field: StudentProfileEditField;
}) {
  const navigate = useNavigate();
  const {
    careers,
    profileValues,
    preferredLocation,
    saveProfile,
    saveCareers,
    setPreferredLocation,
  } = useOutletContext<StudentProfileRouteContext>();

  return (
    <StudentProfileEditPage
      careers={careers}
      field={field}
      onBack={() => navigate('/student/my/profile')}
      onCareersSave={saveCareers}
      onPreferredLocationChange={setPreferredLocation}
      onProfileSave={async (view, values) =>
        (await saveProfile(view, values)) === true
      }
      preferredLocation={preferredLocation}
      profileValues={profileValues}
    />
  );
}

function StudentProfileDetailRoute({ view }: { view: ProfileDetailView }) {
  const navigate = useNavigate();
  const { isProfileLoading, isProfileUnavailable, profileValues, saveProfile } =
    useOutletContext<StudentProfileRouteContext>();

  return (
    <StudentProfileManagementPage
      initialView={view}
      onBack={() => navigate('/student/my/profile')}
      onSave={saveProfile}
      profileValues={profileValues}
      isLoading={isProfileLoading}
      isProfileUnavailable={isProfileUnavailable}
    />
  );
}

function StudentMatchingConditionLayout() {
  const [businessTypeFlexible, setBusinessTypeFlexible] = useState(false);
  const [hasUnrepresentedWorkTime, setHasUnrepresentedWorkTime] =
    useState(false);
  const [selectedIndustries, setSelectedIndustries] = useState<IndustryId[]>(
    [],
  );
  const [otherIndustry, setOtherIndustry] = useState('');
  const [priorityOrder, setPriorityOrder] = useState<MatchingPriorityId[]>([]);
  const [workLocation, setWorkLocation] = useState<WorkLocation>({
    address: '',
    radius: 500,
  });
  const [workAvailability, setWorkAvailability] = useState<WorkAvailability>(
    INITIAL_WORK_AVAILABILITY,
  );
  const [startDate, setStartDate] = useState('2027-03-14');
  const [updatedSummaryIds, setUpdatedSummaryIds] = useState<
    Set<MatchingConditionSummaryId>
  >(new Set());
  const [isMatchingPreferencesLoading, setIsMatchingPreferencesLoading] =
    useState(true);
  const [baseline, setBaseline] = useState<string | null>(null);
  const [baselinePriority, setBaselinePriority] = useState<string | null>(null);
  const currentValues = JSON.stringify({
    businessTypeFlexible, selectedIndustries, otherIndustry,
    priorityOrder: normalizedPriorityOrder(priorityOrder), workLocation, workAvailability, startDate,
  });

  const applyMatchingPreferences = (
    preferences: StudentMatchingPreferencesResponse,
  ) => {
    const mappedPreferences =
      mapStudentMatchingPreferencesToUiState(preferences);
    setBusinessTypeFlexible(mappedPreferences.businessTypeFlexible);
    setHasUnrepresentedWorkTime(
      hasUnrepresentableWorkTimes(preferences.preferredWorkTimes),
    );
    setSelectedIndustries(mappedPreferences.selectedIndustries);
    setOtherIndustry(mappedPreferences.otherIndustry);
    setPriorityOrder(mappedPreferences.priorityOrder);
    setWorkAvailability(mappedPreferences.workAvailability);
    setWorkLocation(mappedPreferences.workLocation);
  };

  useEffect(() => {
    let isActive = true;

    void studentDataSource
      .getMatchingPreferences()
      .then((preferences) => {
        if (!isActive) return;

        applyMatchingPreferences(preferences);
        const initial = mapStudentMatchingPreferencesToUiState(preferences);
        setBaseline(JSON.stringify({
          businessTypeFlexible: initial.businessTypeFlexible,
          selectedIndustries: initial.selectedIndustries,
          otherIndustry: initial.otherIndustry,
          priorityOrder: normalizedPriorityOrder(initial.priorityOrder),
          workLocation: initial.workLocation,
          workAvailability: initial.workAvailability,
          startDate: '2027-03-14',
        }));
        setBaselinePriority(JSON.stringify(normalizedPriorityOrder(initial.priorityOrder)));
        setUpdatedSummaryIds(
          new Set<MatchingConditionSummaryId>([
            'industry',
            'location',
            'work-time',
          ]),
        );
      })
      .catch(() => {
        setBusinessTypeFlexible(false);
        setSelectedIndustries([]);
        setOtherIndustry('');
        setPriorityOrder([]);
        setWorkAvailability(INITIAL_WORK_AVAILABILITY);
        setWorkLocation({ address: '', radius: 500 });
        setUpdatedSummaryIds(new Set());
      })
      .finally(() => {
        if (isActive) {
          setIsMatchingPreferencesLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const markSummaryUpdated = (summaryId: MatchingConditionSummaryId) => {
    setUpdatedSummaryIds((currentSummaryIds) =>
      new Set(currentSummaryIds).add(summaryId),
    );
  };

  const saveIndustry = async (industries: IndustryId[], industry: string) => {
    const requestBody = mapIndustrySelectionToUpdateRequest(
      industries,
      industry,
      false,
    );

    if (!requestBody) {
      return false;
    }

    try {
      const preferences =
        await studentDataSource.updateMatchingPreferences(requestBody);
      applyMatchingPreferences(preferences);
      markSummaryUpdated('industry');
      return true;
    } catch {
      return false;
    }
  };

  const saveWorkAvailability = async (availability: WorkAvailability) => {
    if (hasUnrepresentedWorkTime) {
      window.alert(
        '현재 화면에 표시할 수 없는 기존 근무시간이 있어 수정할 수 없어요.',
      );
      return false;
    }
    try {
      const preferences = await studentDataSource.updateMatchingPreferences(
        mapWorkAvailabilityToUpdateRequest(availability),
      );
      applyMatchingPreferences(preferences);
      markSummaryUpdated('work-time');
      return true;
    } catch {
      return false;
    }
  };

  const saveWorkLocation = async (location: WorkLocation) => {
    const requestBody = mapWorkLocationToUpdateRequest(location);
    if (!requestBody) {
      return false;
    }

    try {
      const preferences =
        await studentDataSource.updateMatchingPreferences(requestBody);
      applyMatchingPreferences(preferences);
      markSummaryUpdated('location');
      return true;
    } catch {
      return false;
    }
  };

  const savePriorityOrder = async (
    nextPriorityOrder: MatchingPriorityId[] = priorityOrder,
  ) => {
    const requestBody = mapPriorityOrderToUpdateRequest(nextPriorityOrder);

    if (!requestBody) return false;

    try {
      const preferences =
        await studentDataSource.updateMatchingPreferences(requestBody);
      applyMatchingPreferences(preferences);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <Outlet
      context={
        {
          businessTypeFlexible,
          hasChanges: baseline !== null && currentValues !== baseline,
          isMatchingPreferencesLoading,
          isPriorityChanged: baselinePriority !== null && JSON.stringify(normalizedPriorityOrder(priorityOrder)) !== baselinePriority,
          markChangesApplied: () => {
            setBaseline(currentValues);
            setBaselinePriority(JSON.stringify(normalizedPriorityOrder(priorityOrder)));
          },
          otherIndustry,
          priorityOrder,
          selectedIndustries,
          savePriorityOrder,
          setPriorityOrder,
          setIndustry: saveIndustry,
          setStartDate: (date) => {
            setStartDate(date);
            markSummaryUpdated('start-date');
          },
          setWorkAvailability: saveWorkAvailability,
          setWorkLocation: saveWorkLocation,
          startDate,
          updatedSummaryIds,
          workAvailability,
          workLocation,
        } satisfies MatchingConditionRouteContext
      }
    />
  );
}

function StudentMatchingConditionRoute() {
  const navigate = useNavigate();
  const {
    businessTypeFlexible,
    hasChanges,
    isMatchingPreferencesLoading,
    isPriorityChanged,
    markChangesApplied,
    otherIndustry,
    priorityOrder,
    savePriorityOrder,
    selectedIndustries,
    setPriorityOrder,
    startDate,
    updatedSummaryIds,
    workAvailability,
    workLocation,
  } = useOutletContext<MatchingConditionRouteContext>();

  return (
    <StudentMatchingConditionManagementPage
      hasChanges={hasChanges}
      isLoading={isMatchingPreferencesLoading}
      onApply={async () => {
        if (isPriorityChanged && priorityOrder.length !== 4) {
          navigate('/student/my/matching-condition/priority');
          return false;
        }

        if (isPriorityChanged && !(await savePriorityOrder())) return false;
        markChangesApplied();
        return true;
      }}
      onRefresh={async () => {
        const session = getAuthSessionVersion();
        try {
          await studentDataSource.refreshRecommendations();
          if (getAuthSessionVersion() !== session) return false;
          markMatchingConditionsRefreshed(session);
          navigate('/student/matching');
          return true;
        } catch (error) {
          if (getStudentHiringRestriction(error)) navigate('/student/matching');
          return false;
        }
      }}
      onBack={() => navigate('/student/my')}
      onConditionClick={(conditionId) => {
        const detailRoutes: Partial<Record<typeof conditionId, string>> = {
          industry: '/student/my/matching-condition/industry',
          location: '/student/my/matching-condition/location',
          priority: '/student/my/matching-condition/priority',
          'start-date': '/student/my/matching-condition/start-date',
          'work-time': '/student/my/matching-condition/work-time',
        };
        const detailRoute = detailRoutes[conditionId];

        if (detailRoute) {
          navigate(detailRoute);
        }
      }}
      onPriorityChange={setPriorityOrder}
      priorityOrder={priorityOrder}
      summaryValues={{
        industry: updatedSummaryIds.has('industry')
          ? formatMatchingConditionIndustries(
              selectedIndustries,
              otherIndustry,
              businessTypeFlexible,
            )
          : undefined,
        location: updatedSummaryIds.has('location')
          ? workLocation.address || '주소 미입력'
          : undefined,
        'start-date': formatMatchingConditionStartDate(startDate),
        'work-time': updatedSummaryIds.has('work-time')
          ? formatMatchingConditionWorkTime(workAvailability)
          : undefined,
      }}
    />
  );
}

function StudentMatchingConditionIndustryRoute() {
  const navigate = useNavigate();
  const { otherIndustry, selectedIndustries, setIndustry } =
    useOutletContext<MatchingConditionRouteContext>();

  const handleExit = () => navigate('/student/my/matching-condition');

  return (
    <StudentMatchingConditionIndustryPage
      initialOtherIndustry={otherIndustry}
      initialSelectedIndustries={selectedIndustries}
      onBack={handleExit}
      onSave={async (industries, industry) => {
        const isSaved = await setIndustry(industries, industry);
        if (isSaved) handleExit();
        return isSaved;
      }}
    />
  );
}

function StudentMatchingConditionLocationRoute() {
  const navigate = useNavigate();
  const { setWorkLocation, workLocation } =
    useOutletContext<MatchingConditionRouteContext>();

  const handleExit = () => navigate('/student/my/matching-condition');

  return (
    <StudentMatchingConditionLocationPage
      initialLocation={workLocation}
      onBack={handleExit}
      onSave={async (location) => {
        const isSaved = await setWorkLocation(location);
        if (isSaved) handleExit();
        return isSaved;
      }}
    />
  );
}

function StudentMatchingConditionWorkTimeRoute() {
  const navigate = useNavigate();
  const { setWorkAvailability, workAvailability } =
    useOutletContext<MatchingConditionRouteContext>();

  const handleExit = () => navigate('/student/my/matching-condition');

  return (
    <StudentMatchingConditionWorkTimePage
      initialWorkAvailability={workAvailability}
      onBack={handleExit}
      onSave={async (availability) => {
        const isSaved = await setWorkAvailability(availability);
        if (isSaved) handleExit();
        return isSaved;
      }}
    />
  );
}

function StudentMatchingConditionStartDateRoute() {
  const navigate = useNavigate();
  const { setStartDate, startDate } =
    useOutletContext<MatchingConditionRouteContext>();

  const handleExit = () => navigate('/student/my/matching-condition');

  return (
    <StudentMatchingConditionStartDatePage
      initialDate={startDate}
      onBack={handleExit}
      onSave={(date) => {
        setStartDate(date);
        handleExit();
      }}
    />
  );
}

function StudentMatchingConditionPriorityRoute() {
  const navigate = useNavigate();
  const { priorityOrder, savePriorityOrder } =
    useOutletContext<MatchingConditionRouteContext>();

  const handleExit = () => navigate('/student/my/matching-condition');

  return (
    <StudentMatchingConditionPriorityPage
      initialPriorityOrder={priorityOrder}
      onBack={handleExit}
      onSave={async (nextPriorityOrder) => {
        const isSaved = await savePriorityOrder(nextPriorityOrder);
        if (isSaved) handleExit();
        return isSaved;
      }}
    />
  );
}

function StudentNotificationsRoute() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<StudentNotificationSettings>({
    'application-result': true,
    'document-expiry': true,
    'document-status': true,
    'employment-permit': true,
    'matching-recommendation': true,
    'saved-job': true,
    'service-news': true,
  });

  const handleSettingsChange = (id: StudentNotificationId) => {
    setSettings((currentSettings) => ({
      ...currentSettings,
      [id]: !currentSettings[id],
    }));
  };

  return (
    <StudentNotificationSettingsPage
      settings={settings}
      onBack={() => navigate('/student/my')}
      onSettingsChange={handleSettingsChange}
    />
  );
}

function StudentCustomerCenterRoute() {
  const navigate = useNavigate();
  const handleSupportItemClick = (itemId: string) => {
    if (itemId === 'inquiry') {
      navigate('/student/my/customer-center/inquiry');
      return;
    }
    window.alert('상담 기능은 현재 준비 중입니다.');
  };

  return (
    <StudentCustomerCenterPage
      onBack={() => navigate('/student/my')}
      onSupportItemClick={handleSupportItemClick}
    />
  );
}

function StudentDeveloperInquiryRoute() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');

  useEffect(() => {
    let isActive = true;
    void studentDataSource.getProfile().then((profile) => {
      if (isActive && isStudentProfileResponse(profile)) {
        setEmail(profile.email ?? '');
      }
    }).catch(() => {});
    return () => { isActive = false; };
  }, []);

  return (
    <StudentDeveloperInquiryPage
      initialEmail={email}
      onBack={() =>
        navigate(
          location.state?.fromMy === true
            ? '/student/my'
            : '/student/my/customer-center',
        )
      }
    />
  );
}

function StudentTermsRoute() {
  const navigate = useNavigate();
  const handleTermsItemClick = (itemId: TermsItemId) => {
    if (['terms', 'privacy', 'location', 'unique-identification', 'marketing', 'third-party'].includes(itemId)) {
      navigate(`/student/my/terms/${itemId}`);
      return;
    }
    window.alert('해당 기능은 현재 준비 중입니다.');
  };

  return (
    <StudentTermsPrivacyPage
      onBack={() => navigate('/student/my')}
      onTermsItemClick={handleTermsItemClick}
    />
  );
}

const MY_TERM_DETAIL_IDS: Partial<Record<TermsItemId, DetailId>> = {
  terms: 'serviceTerms',
  privacy: 'privacyPolicy',
  'unique-identification': 'uniqueIdentification',
  marketing: 'marketing',
  'third-party': 'thirdPartyProvision',
};

function StudentTermsDetailRoute() {
  const navigate = useNavigate();
  const { termId } = useParams<{ termId: TermsItemId }>();
  const onBack = () => navigate('/student/my/terms');

  if (termId === 'location') {
    return <LocationServiceTermsPage onBack={onBack} showConfirm={false} />;
  }

  const detailId = termId ? MY_TERM_DETAIL_IDS[termId] : undefined;
  return detailId ? (
    <StudentTermDetail detailId={detailId} onBack={onBack} showConfirm={false} />
  ) : (
    <Navigate replace to="/student/my/terms" />
  );
}

function EmployerAuthRoute() {
  return (
    <AuthProvider>
      <Outlet />
      <EmployerSmallScreenAccessNotice />
    </AuthProvider>
  );
}

function SocialAuthCallbackRoute() {
  const location = useLocation();
  if (hasPendingEmployerSocialLogin() && !hasPendingStudentSocialLogin())
    return <Navigate replace to={`/employer/auth/social/callback${location.search}`} />;
  if (hasPendingStudentSocialLogin()) return <StudentSocialAuthCallback />;
  // 완료된 OAuth 주소를 뒤로가기·새로고침으로 재방문해도 유학생으로 간주하지 않는다.
  return <Navigate replace to="/" />;
}

function App() {
  return (
    <EmployerProfileProvider>
      <EmployerWorkplacesProvider>
        {/* prettier-ignore */}
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth/social/callback" element={<SocialAuthCallbackRoute />} />
          <Route path="/student/demo/onboarding" element={<TemporaryStudentDemoRoute />} />
          <Route element={<EmployerAuthRoute />}>
            <Route path="/employer/demo/onboarding" element={<EmployerLoginPage employerDemo />} />
            <Route path="/employer/auth/social/callback" element={<EmployerSocialAuthCallbackPage />} />
            <Route path="/employer/signup/social" element={<EmployerSocialSignupPage />} />
            <Route path="/employer/entry" element={<EmployerLoginPage />} />
            <Route
              path="/employer/login"
              element={<Navigate replace to="/employer/entry" />}
            />
            <Route path="/employer/signup" element={<Navigate replace to="/employer/entry" />} />
            <Route
              path="/employer/onboarding"
              element={
                <ProtectedRoute requiredRole="EMPLOYER">
                  <EmployerOnboardingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/employer"
              element={
                <ProtectedRoute requiredRole="EMPLOYER">
                  <EmployerJobsProvider>
                    <EmployerApplicantsProvider>
                      <EmployerMatchesProvider>
                        <EmployerLayout />
                      </EmployerMatchesProvider>
                    </EmployerApplicantsProvider>
                  </EmployerJobsProvider>
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<EmployerDashboard />} />
              <Route path="jobs" element={<EmployerJobsPage />} />
              <Route path="jobs/new" element={<EmployerJobFormPage />} />
              <Route path="jobs/:jobId" element={<EmployerJobDetailPage />} />
              <Route
                path="jobs/:jobId/edit"
                element={<EmployerJobFormPage />}
              />
              <Route
                path="jobs/:jobId/applicants"
                element={<EmployerApplicantsPage />}
              />
              <Route path="applicants" element={<EmployerApplicantsPage />} />
              <Route
                path="applicants/:applicationId"
                element={<EmployerApplicantDetailPage />}
              />
              <Route path="hired" element={<EmployerHiredStudentsPage />} />
              <Route
                path="hired/:matchId"
                element={<EmployerHiredStudentDetailPage />}
              />
              <Route path="mypage" element={<EmployerMyPage />} />
              <Route path="settings" element={<EmployerSettingsPage />} />
              <Route path="settings/inquiry" element={<EmployerInquiryPage />} />
              <Route path="settings/withdrawal" element={<EmployerWithdrawalPage />} />
              <Route path="settings/faq" element={<EmployerFaqPage />} />
              <Route path="settings/terms" element={<EmployerTermsPage />} />
              <Route path="settings/terms/:termId" element={<EmployerTermDetailPage />} />
              <Route
                path="settings/account"
                element={<EmployerAccountSettingsPage />}
              />
              <Route
                path="notifications"
                element={<EmployerNotificationsPage />}
              />
            </Route>
          </Route>

          <Route element={<StudentSessionBootstrap />}>
            <Route path="/student" element={<StudentSplashRoute />} />
            <Route path="/student/entry" element={<StudentEntryRoute />} />
            <Route path="/student/login" element={<Navigate replace to="/student/entry" />} />
            <Route path="/student/signup" element={<Navigate replace to="/student/entry" />} />
            <Route
              path="/student/onboarding/terms"
              element={<StudentTermsAgreementRoute />}
            />
            <Route
              path="/student/onboarding"
              element={<StudentOnboardingRoute />}
            />
            <Route
              path="/student/onboarding/job-category"
              element={
                <StudentOnboardingRoute initialStep="industrySelection" />
              }
            />
            <Route
              path="/student/onboarding/work-time"
              element={
                <StudentOnboardingRoute initialStep="workTimeSelection" />
              }
            />
            <Route
              path="/student/onboarding/work-location"
              element={
                <StudentOnboardingRoute initialStep="workLocationSelection" />
              }
            />
            <Route
              path="/student/onboarding/work-radius"
              element={
                <StudentOnboardingRoute
                  initialStep="workLocationSelection"
                  initialWorkRadiusOpen
                />
              }
            />
            <Route
              path="/student/onboarding/priority"
              element={
                <StudentOnboardingRoute initialStep="matchingPriority" />
              }
            />
            <Route
              path="/student/onboarding/phone/verification"
              element={<StudentOnboardingRoute initialStep="verification" />}
            />
            <Route
              path="/student/onboarding/phone/verification/error"
              element={
                <StudentOnboardingRoute
                  initialStep="verification"
                  phoneVerificationPreview="error"
                />
              }
            />
            <Route
              path="/student/onboarding/phone/verification/success"
              element={
                <StudentOnboardingRoute
                  initialStep="verification"
                  phoneVerificationPreview="success"
                />
              }
            />
            <Route path="/student/home" element={<StudentHomeRoute />} />
            <Route path="/student/matching" element={<StudentMatchingLayout />}>
              <Route index element={<StudentMatchingRoute />} />
            </Route>
            <Route
              path="/student/applications"
              element={<StudentApplicationsLayout />}
            >
              <Route index element={<StudentApplicationsRoute />} />
              <Route
                path=":applicationId"
                element={<StudentApplicationDetailRouteBoundary />}
              />
              <Route
                path="hiring-complete/:matchId"
                element={<StudentHiringCompleteRoute />}
              />
            </Route>
            <Route path="/student/my" element={<StudentMyRoute />} />
            <Route path="/student/my/withdrawal" element={<StudentWithdrawalRoute />} />
            <Route
              path="/student/my/documents"
              element={<StudentDocumentsLayout />}
            >
              <Route index element={<StudentDocumentsRoute />} />
              <Route
                path="alien-registration"
                element={
                  <StudentDocumentFlowRoute
                    {...STUDENT_DOCUMENT_ROUTE_CONFIG[
                      'alien-registration-card'
                    ]}
                  />
                }
              />
              <Route
                path="enrollment"
                element={
                  <StudentDocumentFlowRoute
                    {...STUDENT_DOCUMENT_ROUTE_CONFIG['enrollment-certificate']}
                  />
                }
              />
              <Route
                path="transcript"
                element={
                  <StudentDocumentFlowRoute
                    {...STUDENT_DOCUMENT_ROUTE_CONFIG.transcript}
                  />
                }
              />
              <Route
                path="topik"
                element={
                  <StudentDocumentFlowRoute
                    {...STUDENT_DOCUMENT_ROUTE_CONFIG['topik-transcript']}
                  />
                }
              />
            </Route>
            <Route
              path="/student/my/work-condition"
              element={<StudentWorkConditionRoute />}
            />
            <Route
              path="/student/my/profile"
              element={<StudentProfileLayout />}
            >
              <Route index element={<StudentProfileRoute />} />
              <Route
                path="basic"
                element={<StudentProfileDetailRoute view="basic" />}
              />
              <Route
                path="residence"
                element={<StudentProfileDetailRoute view="residence" />}
              />
              <Route
                path="academic"
                element={<StudentProfileDetailRoute view="academic" />}
              />
              <Route
                path="language"
                element={<StudentProfileDetailRoute view="language" />}
              />
              {(
                [
                  'birth-date',
                  'phone',
                  'current-region',
                  'preferred-region',
                  'career',
                  'korean-level',
                ] as const
              ).map((field) => (
                <Route
                  element={<StudentProfileEditRoute field={field} />}
                  key={field}
                  path={field}
                />
              ))}
            </Route>
            <Route
              path="/student/my/matching-condition"
              element={<StudentMatchingConditionLayout />}
            >
              <Route index element={<StudentMatchingConditionRoute />} />
              <Route
                path="industry"
                element={<StudentMatchingConditionIndustryRoute />}
              />
              <Route
                path="location"
                element={<StudentMatchingConditionLocationRoute />}
              />
              <Route
                path="work-time"
                element={<StudentMatchingConditionWorkTimeRoute />}
              />
              <Route
                path="start-date"
                element={<StudentMatchingConditionStartDateRoute />}
              />
              <Route
                path="priority"
                element={<StudentMatchingConditionPriorityRoute />}
              />
            </Route>
            <Route
              path="/student/my/notifications"
              element={<StudentNotificationsRoute />}
            />
            <Route
              path="/student/my/customer-center"
              element={<StudentCustomerCenterRoute />}
            />
            <Route
              path="/student/my/customer-center/inquiry"
              element={<StudentDeveloperInquiryRoute />}
            />
            <Route path="/student/my/terms" element={<StudentTermsRoute />} />
            <Route
              path="/student/my/terms/:termId"
              element={<StudentTermsDetailRoute />}
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </EmployerWorkplacesProvider>
    </EmployerProfileProvider>
  );
}

export default App;
