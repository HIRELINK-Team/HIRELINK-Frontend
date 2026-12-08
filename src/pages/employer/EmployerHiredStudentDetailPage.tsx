import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getStudentNationalityLabel } from '../../adapters/studentProfile';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmployerWorkingConditionsAnalysis from '../../components/employer/EmployerWorkingConditionsAnalysis';
import PhoneNumber from '../../components/employer/PhoneNumber';
import ApplicantDocumentList from '../../components/employer/ApplicantDocumentList';
import EmployerHiredStudentDocuments from '../../components/employer/EmployerHiredStudentDocuments';
import EmployerProfileImage from '../../components/employer/EmployerProfileImage';
import EmployerAppliedJobSummary from '../../components/employer/EmployerAppliedJobSummary';
import EmployerStudentName from '../../components/employer/EmployerStudentName';
import { IS_DEMO_MODE } from '../../config/demoMode';
import { DEMO_EMPLOYER_WORKING_CONDITIONS } from '../../mocks/employerWorkingConditions';
import { getApiErrorResponse, getApiErrorStatus } from '../../api/errors';
import { getEmployerWorkingConditions } from '../../api/employerWorkingConditions';
import { useEmployerApplicants } from '../../hooks/useEmployerApplicants';
import { useEmployerMatches } from '../../hooks/useEmployerMatches';
import { useEmployerStudentDocumentsStatus } from '../../hooks/useEmployerStudentDocumentsStatus';
import type { WorkingConditions } from '../../types/studentWorkingConditions';
import { DAY_OF_WEEK_VALUES } from '../../types/workSchedule';
import {
  formatApplicationDate,
  formatApplicationWorkTimes,
} from '../../utils/application';
import { formatWage } from '../../utils/jobPosting';
import { getStudentProfileImage } from '../../utils/studentProfileImage';
import analysisLockOpen from '../../assets/employer/analysis-lock-open.svg';
import analysisLockClosed from '../../assets/employer/analysis-lock-closed.svg';

type DetailTab = 'QUALIFICATION' | 'WORK_ELIGIBILITY_ANALYSIS';

type AnalysisState =
  | { matchId: number; status: 'loading' }
  | { matchId: number; status: 'success'; conditions: WorkingConditions }
  | { matchId: number; status: 'error'; message: string; canRetry: boolean };

const ANALYSIS_ERROR_CODES = [
  'ACTIVE_BADGE_REQUIRED',
  'FORBIDDEN',
  'WITHDRAWN_ACCOUNT',
  'EMPLOYMENT_MATCH_NOT_FOUND',
  'WORKING_CONDITIONS_DATA_INCOMPLETE',
  'ACCREDITED_UNIVERSITY_LIST_UNAVAILABLE',
];
const DEMO_DOCUMENTS = [
  {
    id: 'registration',
    name: '외국인등록증',
    submittedAt: '2026.09.02',
    expiresAt: '2027.01.09',
  },
  {
    id: 'enrollment',
    name: '재학증명서',
    submittedAt: '2026.09.02',
  },
  {
    id: 'transcript',
    name: '성적증명서',
    submittedAt: '2026.09.02',
  },
  {
    id: 'topik',
    name: 'TOPIK 성적증명서',
    submittedAt: '2026.09.02',
  },
];

function getMatchErrorMessage(error: unknown) {
  const status = getApiErrorStatus(error);
  const apiError = getApiErrorResponse(error);
  if (status === 400) return apiError?.message ?? '매칭 번호를 확인해 주세요.';
  if (status === 401) return '로그인 정보를 확인하지 못했습니다.';
  if (status === 403) return '이 채용 정보를 조회할 권한이 없습니다.';
  if (status === 404) return '채용 완료 정보를 찾지 못했습니다.';
  if (status && status >= 500)
    return '서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
  return apiError?.message ?? '채용 완료 정보를 불러오지 못했습니다.';
}

function getApplicationErrorMessage(error: unknown) {
  const status = getApiErrorStatus(error);
  const apiError = getApiErrorResponse(error);
  if (status === 401) return '로그인 정보를 확인하지 못했습니다.';
  if (status === 403) return '자격 정보를 확인할 권한이 없습니다.';
  if (status === 404) return '지원자의 자격 정보를 찾지 못했습니다.';
  if (status && status >= 500)
    return '자격 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
  return apiError?.message ?? '지원자의 자격 정보를 불러오지 못했습니다.';
}

function EmployerHiredStudentDetailPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { matchId } = useParams();
  const { matchDetails, loadMatchDetail } = useEmployerMatches();
  const { applicationDetails, loadApplicationDetail } = useEmployerApplicants();
  const numericMatchId = Number(matchId);
  const isValidMatchId = Number.isInteger(numericMatchId) && numericMatchId > 0;
  const detail = isValidMatchId ? matchDetails[numericMatchId] : undefined;
  const { hasTemporaryHirelinkBadge } = useEmployerStudentDocumentsStatus(
    detail && !detail.studentDataMasked ? detail.matchId : null,
  );
  const applicationId = detail?.applicationId;
  const application =
    applicationId && !detail?.studentDataMasked
      ? applicationDetails[applicationId]
      : undefined;
  const [loadError, setLoadError] = useState<string | null>(
    isValidMatchId ? null : '올바른 채용 완료 번호가 아니에요.',
  );
  const [applicationLoadFailure, setApplicationLoadFailure] = useState<{
    applicationId: number;
    message: string;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('QUALIFICATION');
  const [analysisState, setAnalysisState] = useState<AnalysisState | null>(
    null,
  );
  // Keep the last access result independently of the result panel/error modal.
  // Document registration alone must never imply permission to view an analysis.
  const [analysisAccess, setAnalysisAccess] = useState<{
    matchId: number;
    available: boolean;
  } | null>(null);
  const canViewAnalysis =
    analysisAccess?.matchId === numericMatchId &&
    analysisAccess.available;
  if (analysisState && analysisState.matchId !== numericMatchId) {
    // Do not retain another match's analysis when the route changes.
    setAnalysisState(null);
  }
  const analysisRequestRef = useRef({ id: 0, inFlight: false });
  const currentAnalysis =
    analysisState?.matchId === numericMatchId ? analysisState : null;
  const isAnalysisLoading = currentAnalysis?.status === 'loading';
  // UI-only preview while server access is unknown; never bypass the analysis API.
  // A completed access check (including denial) takes precedence over the 4/4 hint.
  const isAnalysisLockOpen = Boolean(
    detail &&
      !detail.studentDataMasked &&
      (isAnalysisLoading
        ? hasTemporaryHirelinkBadge || canViewAnalysis
        : analysisAccess?.matchId === numericMatchId
          ? analysisAccess.available
          : hasTemporaryHirelinkBadge),
  );
  const analysisConditions =
    currentAnalysis?.status === 'success' ? currentAnalysis.conditions : null;
  const analysisError =
    currentAnalysis?.status === 'error' ? currentAnalysis : null;
  const visibleTab = analysisConditions ? activeTab : 'QUALIFICATION';
  const applicationLoadError =
    applicationLoadFailure &&
    applicationLoadFailure.applicationId === applicationId
      ? applicationLoadFailure.message
      : null;

  const handleOpenAnalysis = async () => {
    if (
      analysisRequestRef.current.inFlight ||
      visibleTab === 'WORK_ELIGIBILITY_ANALYSIS'
    )
      return;
    setAnalysisAccess({ matchId: numericMatchId, available: false });
    if (
      !isValidMatchId ||
      !detail ||
      !Number.isSafeInteger(detail.matchId) ||
      detail.matchId <= 0 ||
      detail.matchId !== numericMatchId
    ) {
      setAnalysisState({
        matchId: numericMatchId,
        status: 'error',
        message: '올바른 채용 완료 번호가 아니에요.',
        canRetry: false,
      });
      return;
    }
    if (IS_DEMO_MODE) {
      setAnalysisAccess({ matchId: numericMatchId, available: true });
      setAnalysisState({
        matchId: numericMatchId,
        status: 'success',
        conditions: DEMO_EMPLOYER_WORKING_CONDITIONS,
      });
      setActiveTab('WORK_ELIGIBILITY_ANALYSIS');
      return;
    }

    const request = ++analysisRequestRef.current.id;
    analysisRequestRef.current.inFlight = true;
    setAnalysisState({ matchId: numericMatchId, status: 'loading' });
    try {
      const conditions = await getEmployerWorkingConditions(detail.matchId);
      if (analysisRequestRef.current.id !== request) return;
      if (!conditions.basicInformation) {
        throw new Error('Invalid working conditions response');
      }
      setAnalysisAccess({ matchId: numericMatchId, available: true });
      setAnalysisState({
        matchId: numericMatchId,
        status: 'success',
        conditions,
      });
      setActiveTab('WORK_ELIGIBILITY_ANALYSIS');
    } catch (error: unknown) {
      if (analysisRequestRef.current.id !== request) return;
      const status = getApiErrorStatus(error);
      const apiError = getApiErrorResponse(error);
      const isKnownCode = ANALYSIS_ERROR_CODES.includes(apiError?.code ?? '');
      setAnalysisState({
        matchId: numericMatchId,
        status: 'error',
        message:
          status === 400 || status === 401
            ? getMatchErrorMessage(error)
            : isKnownCode
              ? t(`employerWorkingConditions.errors.${apiError?.code}`)
              : (apiError?.message ??
                t('employerWorkingConditions.errors.failed')),
        canRetry:
          status === 400 || status === 401
            ? false
            : isKnownCode
              ? apiError?.code === 'ACCREDITED_UNIVERSITY_LIST_UNAVAILABLE'
              : !status || status === 429 || status >= 500,
      });
    } finally {
      if (analysisRequestRef.current.id === request) {
        analysisRequestRef.current.inFlight = false;
      }
    }
  };

  const handleShowQualification = () => {
    if (analysisRequestRef.current.inFlight) return;
    setAnalysisState(null);
    setActiveTab('QUALIFICATION');
  };

  useEffect(() => {
    const requestState = analysisRequestRef.current;
    return () => {
      requestState.id += 1;
      requestState.inFlight = false;
    };
  }, [numericMatchId]);

  useEffect(() => {
    if (!isValidMatchId || detail) return;
    let isActive = true;
    loadMatchDetail(numericMatchId)
      .then(() => {
        if (isActive) setLoadError(null);
      })
      .catch((error: unknown) => {
        if (isActive) setLoadError(getMatchErrorMessage(error));
      });
    return () => {
      isActive = false;
    };
  }, [detail, isValidMatchId, loadMatchDetail, numericMatchId]);

  useEffect(() => {
    if (!applicationId || application || detail?.studentDataMasked) return;
    let isActive = true;
    loadApplicationDetail(applicationId)
      .then(() => {
        if (isActive) setApplicationLoadFailure(null);
      })
      .catch((error: unknown) => {
        if (isActive) {
          setApplicationLoadFailure({
            applicationId,
            message: getApplicationErrorMessage(error),
          });
        }
      });
    return () => {
      isActive = false;
    };
  }, [
    application,
    applicationId,
    detail?.studentDataMasked,
    loadApplicationDetail,
  ]);

  if (isValidMatchId && !detail && !loadError) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] items-center justify-center text-sm text-[#70737c]">
        채용 완료 정보를 불러오는 중이에요.
      </div>
    );
  }

  if (loadError || !detail) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center py-16 text-center">
        <h1 className="text-2xl font-semibold text-[#171719]">
          채용 완료 정보를 확인할 수 없어요
        </h1>
        <p className="mt-2 text-base text-[#70737c]">
          {loadError ?? '채용 유학생 목록에서 다시 확인해 주세요.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/employer/hired')}
          className="mt-6 h-10 rounded-lg bg-[#00b894] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#00a886]"
        >
          채용 유학생 목록으로
        </button>
      </div>
    );
  }

  const studentName =
    detail.student?.name ?? detail.contact?.name ?? '유학생 정보 없음';
  const profileImage = detail.studentDataMasked
    ? null
    : getStudentProfileImage(detail.student?.profileImageNumber ?? null);
  const nationality = detail.studentDataMasked
    ? ''
    : getStudentNationalityLabel(
        detail.student?.nationality ?? application?.applicant?.nationality ?? '',
      );
  const joinedDate = detail.studentDataMasked ? null : detail.student?.joinedDate;
  const age = detail.studentDataMasked ? null : detail.student?.age;
  // This is the service registration date, not a birth date. Use the API's age.
  const joinedDateLabel = joinedDate ? formatApplicationDate(joinedDate) : '';
  const joinedDateSummary =
    joinedDateLabel && age != null
      ? t('employerHiredStudent.joinedDateWithAge', {
          date: joinedDateLabel,
          age,
        })
      : joinedDateLabel;
  const wageSummary = formatWage(
    detail.wageType,
    detail.wageAmount,
  ).replace(/^시급\s+/, '');
  const workTimeSummary = formatApplicationWorkTimes(
    [...detail.workTimes].sort(
      (left, right) =>
        DAY_OF_WEEK_VALUES.indexOf(left.dayOfWeek) -
          DAY_OF_WEEK_VALUES.indexOf(right.dayOfWeek) ||
        left.startTime.localeCompare(right.startTime),
    ),
  )
    .replaceAll('·', '')
    .replace(/:00\b/g, '')
    .replace(/(\d)(?= \/ |$)/g, '$1시');
  // Use structured fields instead of a title that may already contain pay/schedules.
  const jobSummary = [detail.workplaceName.trim(), wageSummary, workTimeSummary]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="w-full max-w-[970px] pt-[46px] pb-16">
      <header>
        <h1 className="text-[28px] leading-[35px] font-semibold tracking-[-0.56px] text-[#1d1f20]">
          채용 유학생 상세
        </h1>
        <p className="mt-1.5 text-base leading-5 font-normal text-[#55595b]">
          {studentName}의 근무 시간과 서류 유효기간을 확인합니다
        </p>
      </header>

      <section className="mt-[31px] grid min-h-[146px] items-center gap-6 rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-6 py-6 shadow-[0_2px_8px_-2px_rgba(23,23,25,0.1),0_1px_2px_rgba(23,23,25,0.06)] md:grid-cols-[75px_minmax(0,1fr)] lg:grid-cols-[75px_minmax(0,1fr)_220px] lg:pl-8">
        <EmployerProfileImage
          src={profileImage}
          hasTemporaryBadge={hasTemporaryHirelinkBadge}
          className={`size-[75px] rounded-full bg-[#f3f4f4] ${hasTemporaryHirelinkBadge ? 'scale-[1.04]' : ''}`}
        />

        <div className="min-w-0">
          <EmployerStudentName
            as="h2"
            name={studentName}
            hasTemporaryBadge={hasTemporaryHirelinkBadge}
            size="detail"
            className="text-[22px] leading-[1.25] font-medium text-[#1d1f20]"
          />
          <div className="mt-[3px] flex flex-wrap items-center gap-x-4 gap-y-1 text-base leading-5 font-medium text-[#55595b]">
            {nationality && <span>{nationality}</span>}
            {nationality && joinedDateSummary && (
              <span aria-hidden="true" className="h-3.5 w-px bg-[#d3d6d7]" />
            )}
            {joinedDateSummary && <span>{joinedDateSummary}</span>}
            {!nationality && !joinedDateSummary && '-'}
          </div>
          <EmployerAppliedJobSummary summary={jobSummary} />
        </div>

        <div className="md:col-start-2 lg:col-start-auto lg:justify-self-end">
          <p className="text-base text-[#70737c]">전화번호</p>
          <PhoneNumber
            value={detail.contact?.phoneNumber ?? '—'}
            className="mt-1 text-[22px] leading-[1.25] font-medium text-[#1d1f20]"
          />
        </div>
      </section>

      <div
        className="mt-11 flex items-end gap-5 border-b border-[#e6e8e9]"
        role="tablist"
        aria-label="채용 유학생 상세 정보"
      >
        <button
          type="button"
          role="tab"
          aria-selected={visibleTab === 'QUALIFICATION'}
          onClick={handleShowQualification}
          disabled={isAnalysisLoading}
          className={`px-3 pb-[7px] text-lg leading-[1.25] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00b894] ${
            visibleTab === 'QUALIFICATION'
              ? 'border-b-2 border-[#00b894] font-medium text-[#171719]'
              : 'text-[#8b95a1]'
          }`}
        >
          증빙 서류 확인
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={visibleTab === 'WORK_ELIGIBILITY_ANALYSIS'}
          aria-busy={isAnalysisLoading}
          disabled={isAnalysisLoading}
          onClick={() => void handleOpenAnalysis()}
          title={t(
            isAnalysisLockOpen
              ? canViewAnalysis
                ? 'employerWorkingConditionsUi.analysisAvailable'
                : 'employerWorkingConditionsUi.analysisDocumentsReady'
              : 'employerWorkingConditionsUi.analysisUnavailable',
          )}
          className={`flex items-center gap-1 px-3 pb-[7px] text-lg leading-[1.25] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00b894] ${
            visibleTab === 'WORK_ELIGIBILITY_ANALYSIS'
              ? 'border-b-2 border-[#00b894] font-medium text-[#171719]'
              : 'text-[#8b95a1] hover:text-[#70737c]'
          }`}
        >
          <span>근로자격 확인 분석</span>
          <span
            className="flex size-[18px] shrink-0 items-center justify-center"
            aria-hidden="true"
          >
            <img
              src={isAnalysisLockOpen ? analysisLockOpen : analysisLockClosed}
              alt=""
            />
          </span>
        </button>
      </div>

      {isAnalysisLoading && (
        <p role="status" className="mt-4 text-sm text-[#70737c]">
          {t('employerWorkingConditions.loading')}
        </p>
      )}

      {visibleTab === 'WORK_ELIGIBILITY_ANALYSIS' && analysisConditions && (
        <EmployerWorkingConditionsAnalysis
          conditions={analysisConditions}
          workTimes={detail.workTimes}
        />
      )}

      {visibleTab === 'QUALIFICATION' && (
        <section className="mt-[30px] min-w-0">
          {applicationLoadError && (
            <p role="alert" className="mb-3 text-sm text-[#70737c]">
              {applicationLoadError}
            </p>
          )}
          {IS_DEMO_MODE ? (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-lg leading-[1.25] font-medium text-[#1d1f20]">
                  증빙 서류 상태
                </h3>
                <span className="text-sm text-[#70737c]">
                  4개 중 4개 등록 · 데모
                </span>
              </div>
              <div className="mt-4 min-w-0">
                <div className="min-h-[156px] rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-5 py-[15px] shadow-[0_2px_8px_-2px_rgba(23,23,25,0.1),0_1px_2px_rgba(23,23,25,0.06)]">
                  <ApplicantDocumentList documents={DEMO_DOCUMENTS} grid />
                </div>
              </div>
            </>
          ) : (
            <EmployerHiredStudentDocuments
              key={detail.matchId}
              matchId={detail.matchId}
            />
          )}
        </section>
      )}

      {analysisError && (
        <ConfirmModal
          title={t('employerWorkingConditions.errorTitle')}
          cancelLabel={
            analysisError.canRetry
              ? t('employerWorkingConditions.close')
              : undefined
          }
          confirmLabel={
            analysisError.canRetry
              ? t('employerWorkingConditions.retry')
              : t('common.confirm')
          }
          onCancel={() => setAnalysisState(null)}
          onConfirm={() => {
            if (analysisError.canRetry) void handleOpenAnalysis();
            else setAnalysisState(null);
          }}
        >
          <p role="alert" className="mt-3 text-base leading-6 text-[#70737c]">
            {analysisError.message}
          </p>
        </ConfirmModal>
      )}
    </div>
  );
}

export default EmployerHiredStudentDetailPage;
