import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import progressLine from '../../assets/employer/progress-line.svg';
import announceIcon from '../../assets/employer/process-announce.svg';
import fileIcon from '../../assets/employer/process-file.svg';
import checkIcon from '../../assets/employer/process-check.svg';
import landmarkIcon from '../../assets/employer/process-landmark.svg';
import applicantsIcon from '../../assets/employer/applicants.svg';
import jobsIcon from '../../assets/employer/jobs.svg';
import ConfirmModal from '../../components/common/ConfirmModal';
import CountdownTimer from '../../components/common/CountdownTimer';
import AgreementCheckbox from '../../components/common/AgreementCheckbox';
import Toast from '../../components/common/Toast';
import EmployerProfileImage from '../../components/employer/EmployerProfileImage';
import ApplicantActionModal, {
  type ApplicantAction,
} from '../../components/employer/ApplicantActionModal';
import { getApiErrorResponse, getApiErrorStatus } from '../../api/errors';
import { useEmployerApplicants } from '../../hooks/useEmployerApplicants';
import { useEmployerDashboard } from '../../hooks/useEmployerDashboard';
import { useEmployerJobs } from '../../hooks/useEmployerJobs';
import type { EmployerDashboardApplication } from '../../types/employerDashboard';
import type { JobPostingListItem } from '../../types/jobPosting';
import { formatJobPostingSummary } from '../../utils/jobPosting';
import { getWorkplaceProfileImage } from '../../utils/studentProfileImage';

type DashboardView = 'openJobs' | 'reviewing' | 'pending';

interface SummaryItem {
  id: DashboardView;
  label: string;
  count: number | null;
  unit: '개' | '명';
}

const SUMMARY_ITEMS: Omit<SummaryItem, 'count'>[] = [
  { id: 'openJobs', label: '모집 중 공고', unit: '개' },
  { id: 'reviewing', label: '검토 중 지원자', unit: '명' },
  { id: 'pending', label: '수락 대기', unit: '명' },
];

const hiringSteps = [
  { title: '공고 등록', description: '조건 작성', icon: announceIcon, heading: '근무 조건을 담아 공고를 올려요', detail: '업무 내용, 근무 요일·시간, 시급을 정확하게 작성하세요. 유학생은 체류자격에 따라 근무 가능 시간이 제한돼요.', checks: ['근무 요일·시간과 시급 입력', '필요한 한국어 능력 수준 확인', '공고 게시 후 지원자 알림 확인'] },
  { title: '지원, 제안', description: '지원 받기', icon: fileIcon, heading: '지원자를 확인하고 채용을 제안해요', detail: '지원자의 정보를 확인하고 채용 조건에 맞는 유학생에게 제안하세요.', checks: ['지원자 정보 확인', '채용 제안 보내기', '응답 확인'] },
  { title: '면접', description: '대면,전화', icon: applicantsIcon, heading: '면접으로 채용 조건을 확인해요', detail: '면접과 직무 확인 후 아르바이트 채용조건을 협의합니다.', checks: ['면접 일정 협의', '직무와 근무 조건 확인', '채용 조건 협의'] },
  { title: '채용 전 확인', description: '체크리스트', icon: checkIcon, heading: '계약 전에 서류를 확인해요', detail: '표준근로계약서를 작성하고 필요한 서류를 체크리스트로 점검하세요. 학교 확인이 필요한 항목도 함께 살펴보세요.', checks: ['표준근로계약서 작성 및 서명', '사업자등록증 등 사업장 서류 준비', '학교 확인 필요 항목 점검'] },
  { title: '허가 신청', description: '학교, 출입국', icon: landmarkIcon, heading: '학교 확인 후 취업 허가를 신청해요', detail: '시간제취업 확인서와 필요한 서류를 준비하고 학교 확인 후 허가를 신청합니다.', checks: ['학교 확인 받기', '필요 서류 준비', '시간제취업 허가 신청'] },
  { title: '근무 시작', description: '신고 안내', icon: jobsIcon, heading: '최종 허가를 확인한 후 근무해요', detail: '출입국·외국인관서의 최종 허가를 확인하고 승인된 조건에 따라 근무합니다.', checks: ['최종 허가 확인', '허가된 사업장·기간·시간 확인', '근무 시작'] },
] as const;

function getApplicationActionErrorMessage(error: unknown) {
  const status = getApiErrorStatus(error);
  const apiError = getApiErrorResponse(error);
  if (status === 409)
    return apiError?.message ?? '이미 처리됐거나 응답기한이 지난 지원이에요.';
  if (status === 400)
    return apiError?.message ?? '지원자 상태를 다시 확인해 주세요.';
  if (status === 401) return '로그인 정보를 확인하지 못했습니다.';
  if (status === 403) return '지원자를 관리할 권한이 없습니다.';
  if (status === 404) return '지원자 또는 채용공고를 찾지 못했습니다.';
  if (status && status >= 500)
    return '서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
  return apiError?.message ?? '요청을 처리하지 못했습니다.';
}

function SummaryCard({
  item,
  selected,
  onSelect,
}: {
  item: SummaryItem;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`flex h-[79px] w-full cursor-pointer items-center justify-between rounded-[10px] border px-[22px] text-left shadow-[4px_4px_2px_rgba(0,0,0,0.1)] transition-colors ${
        selected
          ? 'border-[#00b894] bg-[#e5f8f3]'
          : 'border-[#d3d6d7] bg-white hover:border-[rgba(46,108,90,0.35)] hover:bg-[#f8fcfb]'
      }`}
    >
      <span className="block text-lg leading-normal font-medium text-[#707577]">
        {item.label}
      </span>
      <span className="flex items-end gap-1 text-[#1d1f20]">
        <span className="text-[38px] leading-none font-semibold">
          {item.count ?? '—'}
        </span>
        {item.count !== null && (
          <span className="mb-1 text-base leading-normal font-medium">
            {item.unit}
          </span>
        )}
      </span>
    </button>
  );
}

function OutlineButton({
  children,
  compact = false,
  onClick,
}: {
  children: string;
  compact?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-10 w-28 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg border border-[rgba(112,115,124,0.32)] bg-white px-3 font-medium text-[#171719] transition-colors hover:bg-[#f4f4f5] active:bg-[#e8eaed] ${compact ? 'text-xs' : 'text-sm'}`}
    >
      {children}
    </button>
  );
}

function JobList({
  jobs,
  onViewApplicants,
  onEdit,
  onClose,
}: {
  jobs: JobPostingListItem[];
  onViewApplicants: (job: JobPostingListItem) => void;
  onEdit: (job: JobPostingListItem) => void;
  onClose: (job: JobPostingListItem) => void;
}) {
  return (
    <section aria-labelledby="dashboard-list-title">
      <h2
        id="dashboard-list-title"
        className="text-lg leading-[21px] font-semibold text-black"
      >
        모집 중 공고
      </h2>
      <div className="mt-[13px] flex flex-col gap-1.5">
        {jobs.map((job) => (
          <article
            key={job.jobPostingId}
            className="flex h-24 items-center justify-between gap-6 rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-6 shadow-[0_2px_4px_rgba(23,23,25,0.1)]"
          >
            <div className="flex min-w-0 items-center gap-[22px]">
              <EmployerProfileImage
                src={getWorkplaceProfileImage(job.workplaceId)}
              />
              <div className="min-w-0">
                <div className="flex items-start gap-2">
                  <h3 className="text-lg leading-[23px] font-medium text-[#1d1f20]">
                    {job.jobRole ?? '직무 미입력'}
                  </h3>
                  <span className="flex h-[23px] items-center rounded-md bg-[#f4f4f5] px-1.5 text-[10px] font-semibold text-black">
                    모집 중
                  </span>
                </div>
                <p className="mt-1 text-base leading-5 font-normal text-[#707577]">
                  {formatJobPostingSummary(job)}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2.5 pr-5">
              <OutlineButton compact onClick={() => onViewApplicants(job)}>
                지원자 보기
              </OutlineButton>
              <OutlineButton compact onClick={() => onEdit(job)}>
                수정
              </OutlineButton>
              <OutlineButton compact onClick={() => onClose(job)}>
                모집 마감
              </OutlineButton>
            </div>
          </article>
        ))}
        {jobs.length === 0 && (
          <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-[#c7cbd1] bg-white text-sm text-[#70737c]">
            현재 모집 중인 공고가 없어요.
          </div>
        )}
      </div>
    </section>
  );
}

function ApplicantList({
  view,
  applicants,
  onAction,
}: {
  view: Exclude<DashboardView, 'openJobs'>;
  applicants: EmployerDashboardApplication[];
  onAction: (
    action: ApplicantAction,
    applicant: EmployerDashboardApplication,
  ) => void;
}) {
  const isReviewing = view === 'reviewing';

  return (
    <section aria-labelledby="dashboard-list-title">
      <h2
        id="dashboard-list-title"
        className="text-lg leading-[21px] font-semibold text-black"
      >
        {isReviewing ? '검토 중 지원자' : '수락 대기'}
      </h2>
      <div className="mt-[7px] grid h-8 grid-cols-[56px_repeat(5,minmax(64px,104px))_minmax(322px,1fr)] items-center rounded-lg bg-[#e6e8e9] px-2 text-center text-xs font-semibold text-[#171719] xl:grid-cols-[80px_repeat(5,104px)_1fr] xl:px-6">
        <span aria-hidden="true" />
        <span>이름</span>
        <span>국적</span>
        <span>비자</span>
        <span>공고 일치율</span>
        <span>남은 시간</span>
        <span className="ml-[18px] flex w-24 justify-center">관리</span>
      </div>
      {applicants.map((dashboardApplicant) => {
        const applicant = dashboardApplicant.application;
        const deadline = isReviewing
          ? applicant.employerResponseDeadline
          : applicant.studentResponseDeadline;

        return (
          <article
            key={applicant.applicationId}
            className="mt-[15px] grid h-24 grid-cols-[56px_repeat(5,minmax(64px,104px))_minmax(322px,1fr)] items-center rounded-xl border border-[rgba(112,115,124,0.08)] bg-white px-2 text-center shadow-[0_1px_2px_-1px_rgba(23,23,23,0.1)] xl:grid-cols-[80px_repeat(5,104px)_1fr] xl:px-6"
          >
            {applicant.profileImageUrl ? (
              <img
                src={applicant.profileImageUrl}
                alt=""
                className="size-12 rounded-full bg-[#e1e2e4] object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="size-12 rounded-full bg-[#e1e2e4]"
              />
            )}
            <strong className="text-base font-medium text-[#171719]">
              {applicant.applicantName ?? '유학생 정보 없음'}
            </strong>
            <span className="text-base font-medium text-[#70737c]">
              {applicant.nationality}
            </span>
            <span className="text-base font-medium text-[#70737c]">
              {applicant.visaType}
            </span>
            <span className="mx-auto rounded-md bg-[#dcece8] px-2 py-1 text-base font-semibold text-[#007c66]">
              {applicant.matchScore === null ? '—' : `${applicant.matchScore}%`}
            </span>
            <div className="text-base font-medium text-[#171719]">
              {deadline ? <CountdownTimer expiresAt={deadline} /> : '-'}
            </div>
            <div className="flex items-center justify-end gap-2">
              {isReviewing && !applicant.studentDataMasked && (
                <>
                  <OutlineButton
                    onClick={() => onAction('REJECT', dashboardApplicant)}
                  >
                    채용 거절
                  </OutlineButton>
                  <button
                    type="button"
                    onClick={() => onAction('OFFER', dashboardApplicant)}
                    className="flex h-10 w-28 cursor-pointer items-center justify-center rounded-lg bg-[#00b894] px-3 text-xs font-medium text-white transition-colors hover:bg-[#00a886] active:bg-[#00997a]"
                  >
                    채용 제안
                  </button>
                </>
              )}
            </div>
          </article>
        );
      })}
      {applicants.length === 0 && (
        <div className="mt-[15px] flex h-24 items-center justify-center rounded-xl border border-dashed border-[#c7cbd1] bg-white text-sm text-[#70737c]">
          {isReviewing
            ? '응답이 필요한 지원자가 없어요.'
            : '수락을 기다리는 지원자가 없어요.'}
        </div>
      )}
    </section>
  );
}

function HiringProcess() {
  const [selectedStep, setSelectedStep] = useState(0);
  const selected = hiringSteps[selectedStep];

  return (
    <section aria-labelledby="hiring-process-title">
      <h2
        id="hiring-process-title"
        className="text-lg leading-[21px] font-semibold text-black"
      >
        외국인 유학생 채용, 이렇게 진행돼요
      </h2>
      <p className="mt-1 text-sm text-[#6b7684]">단계를 눌러 필요한 준비사항과 담당자를 확인하세요.</p>
      <div className="relative mt-3 rounded-xl bg-white px-6 py-6 shadow-[0_2px_4px_rgba(23,23,25,0.1)]">
        <div className="absolute top-[44px] right-[8%] left-[8%] h-px overflow-hidden">
          <img
            src={progressLine}
            alt=""
            width={845}
            height={1}
            className="block max-w-none"
          />
        </div>
        <ol className="relative flex items-start justify-between">
          {hiringSteps.map((step, index) => (
            <li
              key={step.title}
              className="flex flex-1 flex-col items-center text-center"
            >
              <button type="button" onClick={() => setSelectedStep(index)} aria-pressed={selectedStep === index} className="flex w-full cursor-pointer flex-col items-center">
              <span className={`relative z-[1] flex size-10 items-center justify-center rounded-full border ${selectedStep === index ? 'border-[#00b894] bg-[#00b894]' : 'border-[#e5e8eb] bg-white'}`}>
                <img src={step.icon} alt="" className={`${selectedStep === index ? (index === 0 ? '' : 'brightness-0 invert') : (index === 0 ? 'brightness-0 opacity-60' : '')}`} />
              </span>
              <strong className="mt-2 text-base leading-6 font-medium text-[#191f28]">
                {step.title}
              </strong>
              <span className="mt-0.5 text-sm leading-5 font-normal text-[#8b95a1]">
                {step.description}
              </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-2 flex items-center justify-between gap-8 rounded-xl bg-white px-7 py-6 shadow-[0_2px_4px_rgba(23,23,25,0.1)]" aria-live="polite">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[#00b894]">현재 단계 · {selectedStep + 1}단계</p>
          <h3 className="mt-1 text-lg font-semibold text-[#191f28]">{selected.heading}</h3>
          <p className="mt-1 text-sm leading-5 text-[#6b7684]">{selected.detail}</p>
        </div>
        <ul className="w-[330px] shrink-0 space-y-2 border-l border-[#e5e8eb] pl-7 text-sm text-[#191f28]">
          {selected.checks.map((check) => <li key={check}><span className="mr-3 text-[#00b894]" aria-hidden="true">✓</span>{check}</li>)}
        </ul>
      </div>
      <div className="mt-3 rounded-xl border border-[#c2e5d9] bg-[#e5f8f3] px-6 py-5">
        <p className="font-medium text-[#191f28]">채용 제안 수락 ≠ 합법적인 근무 허가</p>
        <p className="mt-1 text-sm text-[#6b7684]">근로계약을 맺고 학교 확인을 받더라도, 출입국·외국인관서의 최종 허가가 완료되기 전에는 근무를 시작할 수 없어요.</p>
      </div>
    </section>
  );
}

const permitSteps = [
  ['취업 가능 조건 확인', '비자(D-2·D-4), 학적, 한국어 능력, 근무 가능시간을 확인합니다.', '유학생·학교'],
  ['사업장 선정 및 채용 협의', '면접과 직무 확인 후 아르바이트 채용조건을 합의합니다.', '사업주·유학생'],
  ['표준근로계약서 작성', '임금·근무요일·근무시간·업무내용·근로기간을 기재하고 서명합니다.', '사업주·유학생'],
  ['시간제취업 확인서 작성 및 학교 확인', '사업주·학생이 확인서를 작성하고 대학 국제처의 확인을 받습니다.', '유학생·사업주·학교'],
  ['증빙서류 취합', '여권·외국인등록증·성적/출석·어학능력 증빙 및 사업장 서류를 준비합니다.', '유학생·사업주·학교'],
  ['하이코리아로 시간제취업 허가 신청', '해당 전자민원에서 신청정보를 입력하고 서류를 제출합니다.', '유학생'],
  ['출입국·외국인관서 심사 및 최종 허가', '직무·시간·사업장·체류자격 등을 심사하고 허가 여부를 결정합니다.', '출입국관서'],
  ['허가조건 확인 후 근무 시작', '승인된 사업장·기간·시간 범위 내에서만 출근 및 근무합니다.', '유학생·사업주'],
] as const;

function HiringGuidance() {
  const [checkedDocuments, setCheckedDocuments] = useState<Record<string, boolean>>({});

  return (
    <div className="mt-10 space-y-10">
      <section>
        <h2 className="text-lg font-medium text-[#191f28]">채용 확정 후, 실제로 어떤 절차가 진행되나요?</h2>
        <p className="mt-1 text-sm text-[#6b7684]">사업주와 유학생이 해야 할 일을 행정 순서대로 정리했어요.</p>
        <div className="mt-3 grid grid-cols-[minmax(0,600px)_minmax(0,1fr)] gap-4">
          <div className="rounded-xl bg-white p-6 shadow-[0_2px_4px_rgba(23,23,25,0.1)]">
            <h3 className="text-lg font-semibold">시간제취업 허가까지 8단계</h3>
            <ol className="mt-5 space-y-5">{permitSteps.map(([title, description, owner], index) => (
              <li key={title} className="flex gap-4"><span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#e5e8eb] text-sm text-[#6b7684]">{index + 1}</span><div><p className="font-medium text-[#191f28]">{title}</p><p className="mt-1 text-sm text-[#6b7684]">{description}</p><p className="mt-1 text-sm text-[#6b7684]"><span className="font-semibold text-[#006e59]">담당</span> {owner}</p></div></li>
            ))}</ol>
          </div>
          <div className="rounded-xl bg-white p-6 shadow-[0_2px_4px_rgba(23,23,25,0.1)]">
            <h3 className="text-lg font-semibold">누가 무엇을 확인하나요?</h3>
            <div className="mt-5 space-y-6 text-sm text-[#6b7684]">
              <p><strong className="block text-base text-[#191f28]">유학생</strong>취업 가능 조건을 확인하고 서류와 허가 신청을 준비해요.</p>
              <p><strong className="block text-base text-[#191f28]">사업주</strong>근로계약과 사업장 관련 서류를 준비해요.</p>
              <p><strong className="block text-base text-[#191f28]">대학교 국제처</strong>시간제취업 확인서와 학교 확인이 필요한 사항을 살펴봐요.</p>
              <p><strong className="block text-base text-[#191f28]">법무부 출입국·외국인관서</strong>신청 내용을 심사하고 최종 허가 여부를 결정해요.</p>
              <p className="border-l-[3px] border-[#f2b544] pl-3">학교와 개별 조건에 따라 필요한 절차나 서류가 달라질 수 있어요.</p>
            </div>
          </div>
        </div>
      </section>
      <section>
        <h2 className="text-lg font-medium">허가 신청에 필요한 서류</h2>
        <p className="mt-1 text-sm text-[#6b7684]">유학생·사업주·학교가 준비하는 서류를 나누어 확인하세요.</p>
        <div className="mt-3 grid grid-cols-3 divide-x divide-[#e5e8eb] rounded-xl bg-white shadow-[0_2px_4px_rgba(23,23,25,0.1)]">
          {[
            ['유학생이 준비할 서류', '통합신청서(신고서)', '여권', '외국인등록증', '성적증명서 또는 출석증명서', '한국어 능력 등 인정 증빙'],
            ['사업주가 제공할 서류', '표준근로계약서', '사업자등록증 사본'],
            ['학교가 확인할 서류', '외국인 유학생 시간제취업 확인서'],
          ].map(([title, ...items]) => (
            <div key={title} className="p-6">
              <h3 className="font-semibold">{title}</h3>
              <ul className="mt-5 space-y-4 text-sm text-[#6b7684]">
                {items.map((item) => {
                  const documentKey = `${title}:${item}`;
                  return (
                    <li key={item}>
                      <label className="flex cursor-pointer items-start gap-3">
                        <AgreementCheckbox
                          checked={checkedDocuments[documentKey] ?? false}
                          onChange={(checked) =>
                            setCheckedDocuments((current) => ({
                              ...current,
                              [documentKey]: checked,
                            }))
                          }
                        />
                        <span>{item}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="text-lg font-medium">공식 기관에서 한 번 더 확인하세요</h2>
        <p className="mt-1 text-sm text-[#6b7684]">법령·학교 정책·개별 학생 조건에 따라 달라질 수 있는 사항은 공식 기관의 안내를 확인해 주세요.</p>
        <div className="mt-3 grid grid-cols-3 gap-3">{[
          ['하이코리아', '시간제취업 허가 신청 및 결과 확인', 'https://www.hikorea.go.kr/'],
          ['정부24', '외국인 체류 관련 민원·서류 안내', 'https://www.gov.kr/'],
          ['찾기쉬운 생활법령정보', '체류자격과 시간제취업 법령 정보', 'https://www.easylaw.go.kr/'],
        ].map(([title, description, url]) => <a key={title} href={url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl bg-white px-5 py-4 shadow-[0_2px_4px_rgba(23,23,25,0.1)]"><span><span className="block font-medium">{title}</span><span className="mt-1 block text-sm text-[#8b95a1]">{description}</span></span><span aria-hidden="true" className="text-[#8b95a1]">↗</span></a>)}</div>
        <p className="mt-3 text-sm text-[#8b95a1]">문의: 외국인종합안내센터 1345 · 실제 신청 시 학생이 재학 중인 대학 국제처에도 확인하세요.</p>
      </section>
    </div>
  );
}

function EmployerDashboard() {
  const navigate = useNavigate();
  const { closeJob } = useEmployerJobs();
  const { mutatingApplicationIds, offerApplication, rejectApplication } =
    useEmployerApplicants();
  const { data, isLoading, loadError, reloadDashboard, removeRecruitingJob } =
    useEmployerDashboard();
  const [selectedView, setSelectedView] = useState<DashboardView>('openJobs');
  const [jobToClose, setJobToClose] = useState<JobPostingListItem | null>(null);
  const [isClosingJob, setIsClosingJob] = useState(false);
  const [jobCloseError, setJobCloseError] = useState<string | null>(null);
  const [applicantAction, setApplicantAction] = useState<{
    action: ApplicantAction;
    applicant: EmployerDashboardApplication;
  } | null>(null);
  const [isConfirmingAction, setIsConfirmingAction] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const knownApplicationIds = useRef<Set<number> | null>(null);
  const [newApplicationsNotice, setNewApplicationsNotice] = useState<{
    jobPostingId: number;
    count: number;
    jobTitle: string;
  } | null>(null);

  useEffect(() => {
    if (isLoading || loadError || data.failedApplicationJobIds.length > 0) return;

    const applications = [...data.recentApplications, ...data.offeredApplications];
    const currentIds = new Set(applications.map(({ application }) => application.applicationId));
    const previousIds = knownApplicationIds.current;
    knownApplicationIds.current = currentIds;
    if (!previousIds) return;

    const added = data.recentApplications.filter(
      ({ application }) => !previousIds.has(application.applicationId),
    );
    if (added.length === 0) return;
    const jobPostingId = added[0].jobPostingId;
    const job = data.recruitingJobPostings.find((item) => item.jobPostingId === jobPostingId);
    setNewApplicationsNotice({
      jobPostingId,
      count: added.filter((item) => item.jobPostingId === jobPostingId).length,
      jobTitle: job?.jobRole ?? '채용',
    });
  }, [data, isLoading, loadError]);

  useEffect(() => {
    if (!toastMessage) return;
    const timeoutId = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timeoutId);
  }, [toastMessage]);

  const summaryCounts: Record<DashboardView, number> = {
    openJobs: data.recruitingCount,
    reviewing: data.waitingResponseCount,
    pending: data.offeredCount,
  };

  const handleConfirmCloseJob = async () => {
    if (!jobToClose || isClosingJob) return;
    setIsClosingJob(true);
    setJobCloseError(null);
    try {
      await closeJob(jobToClose.jobPostingId);
      removeRecruitingJob(jobToClose.jobPostingId);
      setJobToClose(null);
    } catch (error: unknown) {
      const status = getApiErrorStatus(error);
      const apiError = getApiErrorResponse(error);
      setJobCloseError(
        status === 409
          ? apiError?.code === 'JOB_POSTING_STATE_CONFLICT'
            ? '이미 마감됐거나 모집 중이 아닌 공고예요.'
            : (apiError?.message ?? '현재 공고 상태에서는 마감할 수 없어요.')
          : (apiError?.message ??
              '공고를 마감하지 못했어요. 잠시 후 다시 시도해 주세요.'),
      );
    } finally {
      setIsClosingJob(false);
    }
  };

  const handleApplicantActionConfirm = async () => {
    if (!applicantAction || isConfirmingAction) return;
    const { action, applicant: dashboardApplicant } = applicantAction;
    const { application, jobPostingId } = dashboardApplicant;
    setIsConfirmingAction(true);

    try {
      if (action === 'OFFER') {
        await offerApplication(application.applicationId, jobPostingId);
        setToastMessage(
          `${application.applicantName}님에게 채용제안을 보냈어요. 24시간 안에 응답을 기다려요`,
        );
      } else {
        await rejectApplication(application.applicationId, jobPostingId);
        setToastMessage(`${application.applicantName}님의 지원을 거절했어요.`);
      }
      setApplicantAction(null);
    } catch (error: unknown) {
      setToastMessage(getApplicationActionErrorMessage(error));
    } finally {
      setIsConfirmingAction(false);
    }
  };

  const selectedApplicants =
    selectedView === 'reviewing'
      ? data.recentApplications
      : data.offeredApplications;
  const isInitialStatePending = isLoading || Boolean(loadError);

  return (
    <div className="pt-[46px] pb-10">
      <header>
        <h1 className="text-[28px] leading-[35px] font-semibold tracking-[-0.56px] text-[#1d1f20]">
          안녕하세요, 사장님!
        </h1>
        <p className="mt-1.5 text-base leading-5 font-normal text-[#55595b]">
          필요한 조건에 맞는 유학생을 빠르게 만나보세요.
        </p>
      </header>

      <div
        className="mt-[30px] grid grid-cols-3 gap-3"
        aria-label="대시보드 요약"
      >
        {SUMMARY_ITEMS.map((item) => (
          <SummaryCard
            key={item.id}
            item={{
              ...item,
              count: isInitialStatePending ? null : summaryCounts[item.id],
            }}
            selected={selectedView === item.id}
            onSelect={() => setSelectedView(item.id)}
          />
        ))}
      </div>

      {data.failedApplicationJobIds.length > 0 && !isLoading && (
        <p
          role="status"
          className="mt-4 rounded-lg bg-[#fff8e8] px-4 py-3 text-sm font-medium text-[#9a6700]"
        >
          일부 공고의 지원자 정보를 불러오지 못해 확인된 데이터만 표시하고
          있어요.
        </p>
      )}

      <div className="mt-[22px]">
        {isLoading ? (
          <div className="flex h-36 items-center justify-center rounded-xl bg-white text-sm text-[#70737c]">
            대시보드 정보를 불러오는 중이에요.
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="flex h-36 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[#e05260] bg-white text-sm text-[#e11e1e]"
          >
            <p>{loadError}</p>
            <button
              type="button"
              onClick={() => void reloadDashboard().catch(() => undefined)}
              className="rounded-lg border border-[#e05260] px-4 py-2 font-medium"
            >
              다시 시도
            </button>
          </div>
        ) : selectedView === 'openJobs' ? (
          <JobList
            jobs={data.recruitingJobPostings}
            onViewApplicants={(job) =>
              navigate(`/employer/jobs/${job.jobPostingId}/applicants`)
            }
            onEdit={(job) =>
              navigate(`/employer/jobs/${job.jobPostingId}/edit`)
            }
            onClose={(job) => {
              setJobCloseError(null);
              setJobToClose(job);
            }}
          />
        ) : (
          <ApplicantList
            view={selectedView}
            applicants={selectedApplicants}
            onAction={(action, applicant) =>
              setApplicantAction({ action, applicant })
            }
          />
        )}
      </div>

      <div className={selectedView === 'openJobs' ? 'mt-7' : 'mt-[41px]'}>
        <HiringProcess />
      </div>

      <HiringGuidance />

      {newApplicationsNotice && (
        <ConfirmModal
          title="새 지원자가 도착했어요!"
          cancelLabel="닫기"
          confirmLabel="지원자 보기"
          onCancel={() => setNewApplicationsNotice(null)}
          onConfirm={() => {
            navigate(`/employer/jobs/${newApplicationsNotice.jobPostingId}/applicants`);
            setNewApplicationsNotice(null);
          }}
        >
          <p className="mt-3 text-base text-[#707577]">{newApplicationsNotice.jobTitle} 공고에 새로운 지원자 {newApplicationsNotice.count}명이 있어요.</p>
        </ConfirmModal>
      )}

      {jobToClose && (
        <ConfirmModal
          title="모집을 마감할까요?"
          cancelLabel="취소"
          confirmLabel={isClosingJob ? '마감 중' : '모집 마감'}
          onCancel={() => {
            if (!isClosingJob) setJobToClose(null);
          }}
          onConfirm={handleConfirmCloseJob}
          isCancelDisabled={isClosingJob}
          isConfirmDisabled={isClosingJob}
        >
          <p className="mt-5 flex h-[35px] items-center overflow-hidden rounded-md bg-[#f2f3f5] px-2.5 text-[13px] font-semibold whitespace-nowrap text-[#171719]">
            {jobToClose.jobRole ?? '직무 미입력'} ·{' '}
            {formatJobPostingSummary(jobToClose)}
          </p>
          <div className="mt-[14px] text-base text-[#70737c]">
            <p className="leading-6 font-semibold text-[#e11e1e]">
              마감한 공고는 되돌릴 수 없어요
            </p>
            <p className="leading-[22px] font-normal">
              새 지원자를 받지 않고, 추천 목록에서도 빠져요
            </p>
            <p className="leading-[22px] font-normal">
              이미 지원한 유학생은 계속 관리할 수 있어요
            </p>
            {jobCloseError && (
              <p
                role="alert"
                className="mt-2 text-sm font-medium text-[#e11e1e]"
              >
                {jobCloseError}
              </p>
            )}
          </div>
        </ConfirmModal>
      )}

      {applicantAction && (
        <ApplicantActionModal
          action={applicantAction.action}
          applicantName={applicantAction.applicant.application.applicantName ?? '유학생 정보 없음'}
          isSubmitting={
            isConfirmingAction ||
            mutatingApplicationIds.includes(
              applicantAction.applicant.application.applicationId,
            )
          }
          onCancel={() => setApplicantAction(null)}
          onConfirm={handleApplicantActionConfirm}
        />
      )}

      {toastMessage && <Toast message={toastMessage} />}
    </div>
  );
}

export default EmployerDashboard;
