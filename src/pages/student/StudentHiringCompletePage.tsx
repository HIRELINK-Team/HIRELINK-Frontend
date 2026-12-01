import backIcon from '../../assets/icons/student/matching/back.svg';
import hiringCompleteIllustration from '../../assets/images/student/documents/verification/badge-issued.png';
import { useTranslation } from 'react-i18next';
import type { RecommendedJob } from '../../types/studentMatching';

type StudentHiringCompletePageProps = {
  contactName?: string | null;
  contactPhone?: string | null;
  isMatchDetailLoading?: boolean;
  job: RecommendedJob;
  onBack?: () => void;
  onDetailClick?: (job: RecommendedJob) => void;
  onViewApplications?: () => void;
};

/** The completion state shown immediately after a student accepts an offer. */
export default function StudentHiringCompletePage({
  contactPhone = null,
  isMatchDetailLoading = false,
  job,
  onBack,
  onDetailClick,
  onViewApplications,
}: StudentHiringCompletePageProps) {
  const { t } = useTranslation();
  return (
    <main
      aria-busy={isMatchDetailLoading}
      className="relative mx-auto h-[844px] w-full max-w-[390px] overflow-hidden bg-[#F5F5F5] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#191F28]"
    >
      <button
        aria-label={t('applications.back')}
        className="absolute top-[69px] left-[26px] flex h-4 w-2 items-center justify-center border-0 bg-transparent p-0"
        type="button"
        onClick={onBack}
      >
        <img alt="" className="block h-4 w-2" src={backIcon} />
      </button>

      <img
        alt=""
        className="student-3d-illustration absolute top-[264px] left-1/2 h-[100px] w-[100px] -translate-x-1/2 object-contain"
        src={hiringCompleteIllustration}
      />

      <section className="absolute top-[383px] right-6 left-6 text-center">
        <h1 className="m-0 text-[20px] leading-[1.5] font-semibold tracking-[-0.02em] text-[#191F28]">
          {t('applications.hiringComplete')}
        </h1>
        <p className="mt-[6px] text-[13px] leading-[1.5] tracking-[-0.02em] text-[#8B95A1]">
          <span className="whitespace-pre-line">{t('applications.hiringDescription')}</span>
        </p>
      </section>

      <article className="absolute top-[478px] right-6 left-6 h-[132px] rounded-[20px] bg-white shadow-[1px_1px_20px_rgba(0,0,0,0.04)]">
        <h2 className="absolute top-[20px] right-[60px] left-[23px] m-0 truncate text-[20px] leading-[1.5] font-semibold tracking-[-0.02em] text-[#191F28]">
          {job.companyName}
        </h2>
        <p className="absolute top-[57px] left-[23px] m-0 text-[15px] leading-[1.5]"><span className="font-semibold text-[#009376]">{job.matchRate ?? '—'}%</span> <span className="text-[#909597]">{t('matching.matchFit')}</span></p>
        <span aria-label={t('applications.hired')} className="absolute top-6 right-[26px] grid size-[27px] place-items-center rounded-full bg-[#E5F8F3] text-[#00B894]">✓</span>
        {contactPhone ? (
          <a href={`tel:${contactPhone.replace(/[^+\d]/g, '')}`} className="absolute top-[87px] left-[23px] text-[15px] leading-[1.5] font-medium tracking-[-0.02em] text-[#009376] underline underline-offset-2">
            T. {contactPhone}
          </a>
        ) : null}
        <button
          className="absolute right-[26px] bottom-[21px] flex h-[27px] items-center justify-center rounded-[30px] border border-[#D3D6D7] bg-white px-[13.636px] text-[13px] leading-[1.5] tracking-[-0.02em] text-[#55595B]"
          type="button"
          onClick={() => onDetailClick?.(job)}
        >
          {t('common.viewDetails')}
        </button>
      </article>

      <button
        className="absolute top-[628px] right-6 left-6 h-[57px] rounded-[15px] border-0 bg-[#B8EBDD] text-[20px] leading-[1.5] font-medium tracking-[-0.02em] text-[#006E59]"
        type="button"
        onClick={onViewApplications}
      >
        {t('matching.backHome')}
      </button>
    </main>
  );
}
