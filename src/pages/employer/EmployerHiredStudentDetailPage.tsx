import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ConfirmModal from '../../components/common/ConfirmModal';
import PhoneNumber from '../../components/employer/PhoneNumber';
import ApplicantDocumentList from '../../components/employer/ApplicantDocumentList';
import { IS_DEMO_MODE } from '../../config/demoMode';
import { getApiErrorResponse, getApiErrorStatus } from '../../api/errors';
import {
  getEmployerStudentDocument,
  type EmployerStudentDocumentKind,
} from '../../api/employerStudentDocuments';
import { useEmployerApplicants } from '../../hooks/useEmployerApplicants';
import { useEmployerMatches } from '../../hooks/useEmployerMatches';
import type { EmployerApplicationDetailResponse } from '../../types/application';
import {
  formatApplicationDate,
  formatApplicationWorkTimes,
  formatKoreanLevel,
} from '../../utils/application';
import { formatWage } from '../../utils/jobPosting';

type DetailTab = 'QUALIFICATION' | 'WORK_ELIGIBILITY_ANALYSIS';

const CAN_OPEN_WORK_ELIGIBILITY_ANALYSIS = false;
const ORIGINAL_DOCUMENTS: {
  kind: EmployerStudentDocumentKind;
  name: string;
}[] = [
  { kind: 'enrollment', name: '재학증명서' },
  { kind: 'transcript', name: '성적증명서' },
  { kind: 'topik', name: 'TOPIK 성적증명서' },
];
const DEMO_DOCUMENTS = [
  {
    id: 'alien',
    name: '외국인등록증',
    submittedAt: '2026.09.02',
    expiresAt: '2027.01.09',
  },
  {
    id: 'enrollment',
    name: '재학증명서',
    submittedAt: '2026.09.02',
    expiresAt: '2027.01.09',
  },
  {
    id: 'transcript',
    name: '성적증명서',
    submittedAt: '2026.09.02',
    expiresAt: '2027.01.09',
  },
  {
    id: 'topik',
    name: 'TOPIK 성적증명서',
    submittedAt: '2026.09.02',
    expiresAt: '2027.01.09',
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

function formatCareerSummary(
  careers: NonNullable<
    EmployerApplicationDetailResponse['applicant']
  >['careers'],
) {
  if (careers.length === 0) return '경력 없음';
  return careers.map((career) => career.careerName).join(', ');
}

function QualificationRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid min-h-[45px] flex-1 grid-cols-[88px_minmax(0,1fr)] items-center gap-3 border-b border-[#e1e2e4] last:border-b-0">
      <dt className="whitespace-nowrap text-sm font-medium text-[#70737c]">
        {label}
      </dt>
      <dd className="min-w-0 truncate text-base font-medium text-[#171719]">
        {value}
      </dd>
    </div>
  );
}

function QualificationCard({
  application,
  errorMessage,
  isLoading,
  onOpenAnalysis,
}: {
  application: EmployerApplicationDetailResponse | undefined;
  errorMessage: string | null;
  isLoading: boolean;
  onOpenAnalysis: () => void;
}) {
  if (isLoading) {
    return (
      <div className="flex min-h-[271px] items-center justify-center rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-6 text-center text-sm text-[#70737c] shadow-[0_2px_8px_-2px_rgba(23,23,25,0.1),0_1px_2px_rgba(23,23,25,0.06)]">
        자격 정보를 불러오는 중이에요.
      </div>
    );
  }

  if (!application?.applicant || application.studentDataMasked) {
    return (
      <div className="flex min-h-[271px] items-center justify-center rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-6 text-center text-sm leading-6 text-[#70737c] shadow-[0_2px_8px_-2px_rgba(23,23,25,0.1),0_1px_2px_rgba(23,23,25,0.06)]">
        {errorMessage ?? '자격 정보를 확인할 수 없습니다.'}
      </div>
    );
  }

  const { applicant } = application;
  const koreanLevel =
    applicant.topikLevel === null
      ? formatKoreanLevel(applicant.koreanLevel)
      : `TOPIK ${applicant.topikLevel}급`;

  return (
    <div className="flex h-full min-h-[271px] flex-col rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-6 py-4 shadow-[0_2px_8px_-2px_rgba(23,23,25,0.1),0_1px_2px_rgba(23,23,25,0.06)]">
      <dl className="flex min-w-0 flex-1 flex-col">
        <QualificationRow
          label="자격 만료일"
          value={formatApplicationDate(applicant.visaExpirationDate)}
        />
        <QualificationRow
          label="비자 유형"
          value={applicant.visaType.replace(
            /^([A-Za-z])-?(\d+)(?:-\d+)*$/,
            '$1$2',
          )}
        />
        <QualificationRow label="한국어" value={koreanLevel} />
        <QualificationRow
          label="우대 경력"
          value={formatCareerSummary(applicant.careers)}
        />
        <QualificationRow label="근무 가능 시간" value="확인 불가" />
      </dl>
      <div className="-mt-1 grid grid-cols-[88px_minmax(0,1fr)] gap-3">
        <span aria-hidden="true" />
        <button
          type="button"
          onClick={onOpenAnalysis}
          className="justify-self-start rounded-sm text-sm font-medium text-[#007a63] underline-offset-2 transition-colors hover:text-[#006653] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00b894]"
        >
          분석 보기 &gt;
        </button>
      </div>
    </div>
  );
}

function DocumentsEmptyCard({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="flex h-full min-h-[271px] flex-col items-center justify-center gap-4 rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-8 text-center shadow-[0_2px_8px_-2px_rgba(23,23,25,0.1),0_1px_2px_rgba(23,23,25,0.06)]">
      <p className="text-sm leading-6 text-[#70737c]">
        등록된 증빙 서류 정보를 확인할 수 없습니다.
      </p>
      <button
        type="button"
        onClick={onOpen}
        className="rounded-lg border border-[rgba(112,115,124,0.32)] px-4 py-2 text-sm font-medium text-[#171719] hover:bg-[#f4f4f5]"
      >
        서류 확인
      </button>
    </div>
  );
}

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 18 18"
      className="size-[18px] shrink-0"
      fill="none"
    >
      <path
        d="M5.25 8.25V5.625a3.75 3.75 0 0 1 7.5 0V6.75M4.5 8.25h9a1.5 1.5 0 0 1 1.5 1.5v5.25H3V9.75a1.5 1.5 0 0 1 1.5-1.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function EmployerHiredStudentDetailPage() {
  const navigate = useNavigate();
  const { matchId } = useParams();
  const { matchDetails, loadMatchDetail } = useEmployerMatches();
  const { applicationDetails, loadApplicationDetail } = useEmployerApplicants();
  const numericMatchId = Number(matchId);
  const isValidMatchId = Number.isInteger(numericMatchId) && numericMatchId > 0;
  const detail = isValidMatchId ? matchDetails[numericMatchId] : undefined;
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
  const [isAnalysisUnavailableModalOpen, setIsAnalysisUnavailableModalOpen] =
    useState(false);
  const [isDocumentsUnavailableModalOpen, setIsDocumentsUnavailableModalOpen] =
    useState(false);
  const [documentFiles, setDocumentFiles] = useState<
    {
      kind: EmployerStudentDocumentKind;
      name: string;
      url: string;
      mimeType: string;
    }[]
  >([]);
  const [documentErrors, setDocumentErrors] = useState<string[]>([]);
  const [isDocumentsLoading, setIsDocumentsLoading] = useState(false);
  const documentRequestRef = useRef(0);
  const documentUrlsRef = useRef<string[]>([]);
  const applicationLoadError =
    applicationLoadFailure &&
    applicationLoadFailure.applicationId === applicationId
      ? applicationLoadFailure.message
      : null;

  const handleOpenAnalysis = () => {
    if (CAN_OPEN_WORK_ELIGIBILITY_ANALYSIS) {
      setActiveTab('WORK_ELIGIBILITY_ANALYSIS');
      return;
    }

    setIsAnalysisUnavailableModalOpen(true);
  };

  const handleCloseDocuments = () => {
    documentRequestRef.current += 1;
    documentUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    documentUrlsRef.current = [];
    setDocumentFiles([]);
    setIsDocumentsLoading(false);
    setIsDocumentsUnavailableModalOpen(false);
  };

  const handleOpenDocuments = async () => {
    if (isDocumentsLoading) return;
    setIsDocumentsUnavailableModalOpen(true);
    setDocumentErrors([]);
    if (
      IS_DEMO_MODE ||
      !detail ||
      detail.studentDataMasked ||
      !isValidMatchId
    ) {
      setDocumentErrors(['현재 확인할 수 있는 서류 파일 정보가 없습니다.']);
      return;
    }
    const request = ++documentRequestRef.current;
    setIsDocumentsLoading(true);
    const results = await Promise.allSettled(
      ORIGINAL_DOCUMENTS.map(({ kind }) =>
        getEmployerStudentDocument(detail.matchId, kind),
      ),
    );
    if (documentRequestRef.current !== request) return;

    const files: typeof documentFiles = [];
    const errors: string[] = [];
    results.forEach((result, index) => {
      const document = ORIGINAL_DOCUMENTS[index];
      if (result.status === 'fulfilled') {
        const url = URL.createObjectURL(result.value);
        documentUrlsRef.current.push(url);
        files.push({ ...document, url, mimeType: result.value.type });
      } else {
        const message =
          getApiErrorResponse(result.reason)?.message ??
          (result.reason instanceof Error
            ? result.reason.message
            : '서류를 불러오지 못했어요.');
        errors.push(`${document.name}: ${message}`);
      }
    });
    setDocumentFiles(files);
    setDocumentErrors(errors);
    setIsDocumentsLoading(false);
  };

  useEffect(() => {
    setIsDocumentsUnavailableModalOpen(false);
    setDocumentFiles([]);
    setIsDocumentsLoading(false);
    return () => {
      documentRequestRef.current += 1;
      documentUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      documentUrlsRef.current = [];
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
  const profileImageUrl =
    detail.student?.profileImageUrl ?? application?.applicant?.profileImageUrl;
  const nationality =
    detail.student?.nationality ?? application?.applicant?.nationality ?? '-';
  const visaType =
    detail.student?.visaType ?? application?.applicant?.visaType ?? '-';
  const topikLevel =
    detail.student?.topikLevel ?? application?.applicant?.topikLevel ?? null;
  const jobSummary = `${detail.jobTitle} · ${formatWage(
    detail.wageType,
    detail.wageAmount,
  )} · ${formatApplicationWorkTimes(detail.workTimes)}`;
  const isQualificationLoading = Boolean(
    applicationId &&
    !detail.studentDataMasked &&
    !application &&
    !applicationLoadError,
  );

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

      <section className="mt-7 grid min-h-[146px] items-center gap-6 rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-6 py-6 shadow-[0_2px_8px_-2px_rgba(23,23,25,0.1),0_1px_2px_rgba(23,23,25,0.06)] md:grid-cols-[75px_minmax(0,1fr)] lg:grid-cols-[75px_minmax(0,1fr)_220px] lg:px-8">
        {profileImageUrl ? (
          <img
            src={profileImageUrl}
            alt=""
            className="size-[75px] rounded-full bg-[#f2f3f5] object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="size-[75px] rounded-full bg-[#f2f3f5]"
          />
        )}

        <div className="min-w-0">
          <h2 className="text-[26px] font-semibold text-[#171719]">
            {studentName}
          </h2>
          <p className="mt-1 text-base font-medium text-[#4e5968]">
            {nationality} ·{' '}
            {visaType.replace(/^([A-Za-z])-?(\d+)(?:-\d+)*$/, '$1$2')}
            {topikLevel === null ? '' : ` · TOPIK ${topikLevel}급`}
          </p>
          <div className="mt-2 flex max-w-[540px] items-center gap-2.5 rounded-lg bg-[#e8f7f3] px-3 py-1.5 text-[15px] font-medium">
            <span className="shrink-0 text-[#2e6c5a]">지원 공고</span>
            <span className="truncate text-base text-[#171719]">
              {jobSummary}
            </span>
          </div>
        </div>

        <div className="md:col-start-2 lg:col-start-auto lg:justify-self-end">
          <p className="text-base text-[#70737c]">전화번호</p>
          <PhoneNumber
            value={detail.contact?.phoneNumber ?? '—'}
            className="mt-1 text-[21px] font-semibold text-[#171719]"
          />
        </div>
      </section>

      <div
        className="mt-10 flex items-end gap-5 border-b border-[#e6e8e9]"
        role="tablist"
        aria-label="채용 유학생 상세 정보"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'QUALIFICATION'}
          onClick={() => setActiveTab('QUALIFICATION')}
          className={`px-3 pb-2 text-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00b894] ${
            activeTab === 'QUALIFICATION'
              ? 'border-b-2 border-[#00b894] font-semibold text-[#171719]'
              : 'text-[#8b95a1]'
          }`}
        >
          자격 정보
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'WORK_ELIGIBILITY_ANALYSIS'}
          aria-haspopup="dialog"
          onClick={handleOpenAnalysis}
          className={`flex items-center gap-1 px-3 pb-2 text-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00b894] ${
            activeTab === 'WORK_ELIGIBILITY_ANALYSIS'
              ? 'border-b-2 border-[#00b894] font-semibold text-[#171719]'
              : 'text-[#b0b5bd] hover:text-[#8b95a1]'
          }`}
        >
          <span>근로자격 확인 분석</span>
          {!CAN_OPEN_WORK_ELIGIBILITY_ANALYSIS && <LockIcon />}
        </button>
      </div>

      {activeTab === 'QUALIFICATION' && (
        <div className="mt-6 grid items-stretch gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <section className="flex h-full min-w-0 flex-col">
            <h3 className="text-xl font-semibold text-[#171719]">자격 정보</h3>
            <div className="mt-2 min-w-0 flex-1">
              <QualificationCard
                application={application}
                errorMessage={applicationLoadError}
                isLoading={isQualificationLoading}
                onOpenAnalysis={handleOpenAnalysis}
              />
            </div>
          </section>

          <section className="flex h-full min-w-0 flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold text-[#171719]">
                증빙 서류 상태
              </h3>
              {IS_DEMO_MODE && (
                <span className="text-sm text-[#70737c]">
                  4개 중 4개 등록 · 데모
                </span>
              )}
            </div>
            <div className="mt-2 min-w-0 flex-1">
              {IS_DEMO_MODE ? (
                <div className="h-full rounded-xl border border-[rgba(112,115,124,0.16)] bg-white p-5 shadow-[0_2px_8px_-2px_rgba(23,23,25,0.1),0_1px_2px_rgba(23,23,25,0.06)]">
                  <ApplicantDocumentList documents={DEMO_DOCUMENTS} spacious />
                </div>
              ) : (
                <DocumentsEmptyCard onOpen={() => void handleOpenDocuments()} />
              )}
            </div>
          </section>
        </div>
      )}

      {isAnalysisUnavailableModalOpen && (
        <ConfirmModal
          title="근로자격 분석을 확인할 수 없어요"
          confirmLabel="확인"
          onCancel={() => setIsAnalysisUnavailableModalOpen(false)}
          onConfirm={() => setIsAnalysisUnavailableModalOpen(false)}
        >
          <p className="mt-3 text-base leading-6 text-[#70737c]">
            근로자격 분석 결과가 제공되지 않아 현재 확인할 수 없습니다.
          </p>
        </ConfirmModal>
      )}
      {isDocumentsUnavailableModalOpen && (
        <ConfirmModal
          title={
            isDocumentsLoading || documentFiles.length
              ? '증빙 서류 확인'
              : '서류를 확인할 수 없어요'
          }
          confirmLabel="확인"
          onCancel={handleCloseDocuments}
          onConfirm={handleCloseDocuments}
        >
          <div className="mt-3 max-h-[60vh] space-y-4 overflow-y-auto">
            {isDocumentsLoading && (
              <p className="text-base text-[#70737c]">
                서류를 불러오는 중이에요.
              </p>
            )}
            {documentFiles.map((file) => (
              <section key={file.kind}>
                <h3 className="mb-2 text-base font-medium">{file.name}</h3>
                {file.mimeType === 'application/pdf' ? (
                  <iframe
                    title={file.name}
                    src={file.url}
                    className="h-[400px] w-full border-0"
                  />
                ) : (
                  <img
                    alt={file.name}
                    src={file.url}
                    className="h-auto w-full"
                  />
                )}
              </section>
            ))}
            {documentErrors.map((message) => (
              <p key={message} role="alert" className="text-sm text-[#70737c]">
                {message}
              </p>
            ))}
          </div>
        </ConfirmModal>
      )}
    </div>
  );
}

export default EmployerHiredStudentDetailPage;
