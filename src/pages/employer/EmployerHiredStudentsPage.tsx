import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SelectField from '../../components/common/SelectField';
import ConfirmModal from '../../components/common/ConfirmModal';
import Toast from '../../components/common/Toast';
import { IS_DEMO_MODE } from '../../config/demoMode';
import EmployerHiredStudentRow from '../../components/employer/EmployerHiredStudentRow';
import { getApiErrorResponse, getApiErrorStatus } from '../../api/errors';
import { useEmployerJobs } from '../../hooks/useEmployerJobs';
import { useEmployerMatches } from '../../hooks/useEmployerMatches';
import type { JobPostingListItem } from '../../types/jobPosting';
import { formatJobPostingSummary } from '../../utils/jobPosting';

const ALL_JOBS_VALUE = 'ALL';
const DEMO_DELETED_MATCHES_KEY = 'hirelink.demo.deletedEmployerMatchIds';

function readDemoDeletedIds(): number[] {
  if (!IS_DEMO_MODE) return [];
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(DEMO_DELETED_MATCHES_KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((id): id is number => typeof id === 'number') : [];
  } catch {
    return [];
  }
}

function formatJobOption(job: JobPostingListItem) {
  return `${job.jobRole ?? '직무 미입력'}·${formatJobPostingSummary(job)}`;
}

function getMatchErrorMessage(error: unknown) {
  const status = getApiErrorStatus(error);
  const apiError = getApiErrorResponse(error);
  if (status === 400) return apiError?.message ?? '조회 조건을 확인해 주세요.';
  if (status === 401) return '로그인 정보를 확인하지 못했습니다.';
  if (status === 403) return '채용 유학생을 조회할 권한이 없습니다.';
  if (status === 404) return '채용공고를 찾지 못했습니다.';
  if (status && status >= 500)
    return '서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
  return apiError?.message ?? '채용 유학생을 불러오지 못했습니다.';
}

function EmployerHiredStudentsPage() {
  const navigate = useNavigate();
  const { jobs, loadJobs } = useEmployerJobs();
  const { matches, matchDetails, loadMatches, loadMatchDetail, deleteMatches } = useEmployerMatches();
  const [selectedJobValue, setSelectedJobValue] =
    useState<string>(ALL_JOBS_VALUE);
  const [isJobSelectOpen, setIsJobSelectOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletedDemoIds, setDeletedDemoIds] = useState<number[]>(readDemoDeletedIds);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isDeleteSuccess, setIsDeleteSuccess] = useState(false);
  const visibleMatches = useMemo(() => IS_DEMO_MODE ? matches.filter((match) => !deletedDemoIds.includes(match.matchId)) : matches, [matches, deletedDemoIds]);

  useEffect(() => {
    if (!toastMessage) return;
    const timeout = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timeout);
  }, [toastMessage]);

  const selectableJobs = useMemo(
    () => jobs.filter((job) => job.status !== 'DRAFT'),
    [jobs],
  );
  const jobOptions = useMemo(
    () => [
      { value: ALL_JOBS_VALUE, label: '전체 채용공고' },
      ...selectableJobs.map((job) => ({
        value: String(job.jobPostingId),
        label: formatJobOption(job),
      })),
    ],
    [selectableJobs],
  );

  useEffect(() => {
    void loadJobs().catch(() => undefined);
  }, [loadJobs]);

  useEffect(() => {
    let isActive = true;
    const parsedJobPostingId = Number(selectedJobValue);
    const jobPostingId =
      selectedJobValue === ALL_JOBS_VALUE ||
      !Number.isInteger(parsedJobPostingId)
        ? undefined
        : parsedJobPostingId;

    loadMatches(jobPostingId)
      .catch((error: unknown) => {
        if (isActive) setLoadError(getMatchErrorMessage(error));
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });
    return () => {
      isActive = false;
    };
  }, [loadMatches, selectedJobValue]);

  useEffect(() => {
    if (isLoading || loadError) return;
    for (const match of matches) {
      void loadMatchDetail(match.matchId).catch(() => undefined);
    }
  }, [isLoading, loadError, loadMatchDetail, matches]);

  const handleJobChange = (value: string) => {
    setIsLoading(true);
    setLoadError(null);
    setSelectedIds([]);
    setSelecting(false);
    setSelectedJobValue(value);
  };

  const handleDemoDelete = () => {
    if (!IS_DEMO_MODE || selectedIds.length === 0) return;
    const nextIds = [...new Set([...deletedDemoIds, ...selectedIds])];
    try { sessionStorage.setItem(DEMO_DELETED_MATCHES_KEY, JSON.stringify(nextIds)); } catch { /* 세션 저장을 사용할 수 없으면 현재 화면에만 반영합니다. */ }
    setDeletedDemoIds(nextIds);
    setIsDeleteSuccess(true);
    setToastMessage(`${selectedIds.length}명을 삭제했어요`);
    setSelectedIds([]);
    setSelecting(false);
    setIsDeleteOpen(false);
  };

  const handleDelete = async () => {
    if (isDeleting || selectedIds.length === 0) return;
    if (IS_DEMO_MODE) {
      handleDemoDelete();
      return;
    }
    setIsDeleting(true);
    const deletedCount = selectedIds.length;
    try {
      const groups = new Map<number, number[]>();
      for (const match of visibleMatches) {
        if (!selectedIds.includes(match.matchId)) continue;
        groups.set(match.jobPostingId, [...(groups.get(match.jobPostingId) ?? []), match.matchId]);
      }
      for (const [jobPostingId, ids] of groups) {
        const deleteAll = !selecting && selectedJobValue !== ALL_JOBS_VALUE;
        await deleteMatches(jobPostingId, deleteAll ? undefined : ids);
        setSelectedIds((current) => current.filter((id) => !ids.includes(id)));
      }
      setIsDeleteOpen(false);
      setSelecting(false);
      setSelectedIds([]);
      setIsDeleteSuccess(true);
      setToastMessage(`${deletedCount}명을 삭제했어요`);
      void loadMatches(selectedJobValue === ALL_JOBS_VALUE ? undefined : Number(selectedJobValue), true)
        .catch(() => undefined);
    } catch (error: unknown) {
      setIsDeleteSuccess(false);
      setToastMessage(getApiErrorResponse(error)?.message ?? '채용 유학생을 삭제하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full max-w-[970px] pt-[46px] pb-16">
      <header>
        <h1 className="text-[28px] leading-[35px] font-semibold tracking-[-0.56px] text-[#1d1f20]">
          채용 유학생
        </h1>
        <p className="mt-1.5 text-base leading-5 font-normal text-[#55595b]">
          최종 매칭된 유학생과 채용 정보를 확인합니다
        </p>
      </header>

      <div className="mt-4 flex items-end justify-between gap-4">
      <div className="w-[360px] max-w-full">
        <SelectField
          value={selectedJobValue}
          options={jobOptions}
          placeholder="공고를 선택해 주세요"
          ariaLabel="채용 공고 선택"
          isOpen={isJobSelectOpen}
          onOpenChange={setIsJobSelectOpen}
          onChange={handleJobChange}
          variant="compact"
          truncateText
        />
      </div>
      <div className="flex shrink-0 gap-2">
        {selecting ? <>
          <button type="button" onClick={() => setSelectedIds(selectedIds.length === visibleMatches.length ? [] : visibleMatches.map((match) => match.matchId))} disabled={visibleMatches.length === 0} className="h-8 rounded-lg border border-[#d3d6d7] bg-white px-4 text-sm disabled:opacity-50">{visibleMatches.length > 0 && selectedIds.length === visibleMatches.length ? '전체 해제' : '전체 선택'}</button>
          <button type="button" onClick={() => { setSelecting(false); setSelectedIds([]); }} className="h-8 rounded-lg border border-[#d3d6d7] bg-white px-4 text-sm">취소</button>
          <button type="button" disabled={selectedIds.length === 0} onClick={() => setIsDeleteOpen(true)} className="h-8 rounded-lg bg-[#00b894] px-4 text-sm font-medium text-white disabled:opacity-50">선택 삭제({selectedIds.length})</button>
        </> : <>
          <button type="button" onClick={() => setSelecting(true)} disabled={visibleMatches.length === 0} className="h-8 rounded-lg border border-[#d3d6d7] bg-white px-4 text-sm disabled:opacity-50">선택</button>
          <button type="button" onClick={() => { setSelectedIds(visibleMatches.map((match) => match.matchId)); setIsDeleteOpen(true); }} disabled={visibleMatches.length === 0} className="h-8 rounded-lg border border-[#d3d6d7] bg-white px-4 text-sm disabled:opacity-50">전체 삭제</button>
        </>}
      </div>
      </div>

      <section className="mt-4 space-y-3" aria-label="채용 유학생 목록">
        {!isLoading &&
          !loadError &&
          visibleMatches.map((match) => (
            <EmployerHiredStudentRow
              key={match.matchId}
              match={match}
              detail={matchDetails[match.matchId]}
              selecting={selecting}
              selected={selectedIds.includes(match.matchId)}
              onSelect={(id) => setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])}
              onViewDetails={(matchId) =>
                navigate(`/employer/hired/${matchId}`)
              }
            />
          ))}

        {isLoading && (
          <div className="flex h-40 items-center justify-center rounded-xl bg-white text-sm text-[#70737c]">
            채용 유학생을 불러오는 중이에요.
          </div>
        )}
        {!isLoading && loadError && (
          <div
            role="alert"
            className="flex h-40 items-center justify-center rounded-xl border border-dashed border-[#e05260] text-sm text-[#e11e1e]"
          >
            {loadError}
          </div>
        )}
        {!isLoading && !loadError && visibleMatches.length === 0 && (
          <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-[#c7cbd1] text-sm text-[#70737c]">
            채용 완료된 유학생이 없어요.
          </div>
        )}
      </section>
      {isDeleteOpen && <ConfirmModal title={`채용 유학생 ${selectedIds.length}명을 ${selecting ? '' : '모두 '}삭제할까요?`} cancelLabel="취소" confirmLabel={isDeleting ? '삭제 중' : selecting ? '삭제' : '모두 삭제'} isConfirmDisabled={isDeleting || selectedIds.length === 0} isCancelDisabled={isDeleting} onCancel={() => setIsDeleteOpen(false)} onConfirm={() => void handleDelete()}><p className="mt-4 text-sm text-[#707577]">{IS_DEMO_MODE ? '데모 목록에서 삭제됩니다. 실제 데이터에는 영향을 주지 않아요.' : '선택한 채용 정보가 채용 완료 목록과 상세에서 삭제됩니다.'}</p></ConfirmModal>}
      {toastMessage && <Toast message={toastMessage} variant={isDeleteSuccess ? 'success' : 'default'} />}
    </div>
  );
}

export default EmployerHiredStudentsPage;
