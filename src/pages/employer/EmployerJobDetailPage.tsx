import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import WorkTimeGrid from '../../components/common/WorkTimeGrid';
import { EMPLOYER_INDUSTRY_OPTIONS } from '../../data/employerProfileData';
import { useEmployerJobs } from '../../hooks/useEmployerJobs';
import type { JobPostingDetailResponse } from '../../types/jobPosting';
import { DAY_OF_WEEK_VALUES } from '../../types/workSchedule';
import { jobPostingWorkTimesToSchedule } from '../../utils/jobPosting';

const koreanLabels = { BEGINNER: '초급 · 기초 대화', INTERMEDIATE: '중급 · 일상 대화', ADVANCED: '고급 · 업무 대화', NONE: '무관' } as const;

export default function EmployerJobDetailPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { loadJobDetail } = useEmployerJobs();
  const [job, setJob] = useState<JobPostingDetailResponse | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    if (!jobId || !Number.isFinite(Number(jobId))) { setError(true); return; }
    void loadJobDetail(Number(jobId)).then((detail) => { if (active) setJob(detail); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [jobId, loadJobDetail]);

  if (error) return <p role="alert" className="pt-16 text-center text-[#70737c]">공고 정보를 불러오지 못했어요.</p>;
  if (!job) return <p className="pt-16 text-center text-[#70737c]">공고 정보를 불러오는 중이에요.</p>;

  const schedule = jobPostingWorkTimesToSchedule(job.workTimes);
  const industryLabel =
    EMPLOYER_INDUSTRY_OPTIONS.find(
      (option) => option.value === job.businessTypeName,
    )?.label ?? job.businessTypeName;
  const isNight = DAY_OF_WEEK_VALUES.some((day) => schedule[day].some((range) => range.startMinutes >= 1320 || range.endMinutes > 1440)) && !DAY_OF_WEEK_VALUES.some((day) => schedule[day].some((range) => range.startMinutes >= 360 && range.startMinutes < 1320));
  const rows = [
    ['직무', job.jobRole], ['상태', job.status === 'RECRUITING' ? '모집 중' : job.status === 'DRAFT' ? '임시 저장' : '마감'],
    ['사업장', job.workplaceName], ['사업장 주소', job.workplaceAddress], ['업종', industryLabel], ['채용 인원', job.recruitmentCount == null ? null : `${job.recruitmentCount}명`],
    ['급여', job.wageAmount == null ? null : `${job.wageType === 'MONTHLY' ? '월급' : job.wageType === 'HOURLY' ? '시급' : ''} ${job.wageAmount.toLocaleString('ko-KR')}원`],
    ['근무 시작일', job.workStartDate?.replaceAll('-', '.')], ['한국어 수준', job.requiredKoreanLevel ? koreanLabels[job.requiredKoreanLevel] : null],
    ['모집 마감일', job.applicationDeadlineDate?.replaceAll('-', '.')],
  ];

  return <main className="pt-[46px] pb-12">
    <header className="flex items-center justify-between gap-6"><div><h1 className="text-[28px] leading-[35px] font-semibold text-[#1d1f20]">공고 상세</h1><p className="mt-1.5 text-base text-[#55595b]">등록한 공고의 근무 조건을 확인해요</p></div>{job.status !== 'CLOSED' && <button type="button" onClick={() => navigate(`/employer/jobs/${job.jobPostingId}/edit`)} className="h-12 rounded-xl bg-[#00b894] px-6 text-sm font-medium text-white">공고 수정</button>}</header>
    <div className="mt-9 rounded-xl border border-[rgba(112,115,124,0.16)] bg-white p-8 shadow-[0_2px_4px_rgba(23,23,25,0.1)]">
      <dl className="space-y-3 text-base">{rows.map(([label, value]) => <div key={label} className="grid grid-cols-[140px_1fr] gap-4"><dt className="text-[#707577]">{label}</dt><dd className="text-[#1d1f20]">{value || '미입력'}</dd></div>)}</dl>
      <div className="my-8 h-px bg-[#e6e8e9]" />
      <WorkTimeGrid value={schedule} onChange={() => undefined} readOnly initialViewMode={isNight ? 'NIGHT' : 'DAY'} />
    </div>
  </main>;
}
