import backIcon from '../../../assets/icons/student/documents/back.svg';
import { useTranslation } from 'react-i18next';
import badgeImage from '../../../assets/images/student/documents/verification/badge-issued.png';

type DocumentBadgeIssuedProps = {
  onConfirm: () => void;
};

export function DocumentBadgeIssued({ onConfirm }: DocumentBadgeIssuedProps) {
  const { t } = useTranslation();
  return (
    <main className="relative mx-auto flex h-[100dvh] max-h-[844px] w-full max-w-[390px] flex-col overflow-hidden bg-[#F5F5F5] px-6 pt-[clamp(32px,7.2dvh,61px)] pb-[clamp(24px,4.4dvh,37px)] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#191F28]">
      <button className="-ml-2 grid size-8 place-items-center border-0 bg-transparent p-0" type="button" aria-label={t('common.back')} onClick={onConfirm}>
        <img alt="" className="h-4 w-2" src={backIcon} />
      </button>
      <section className="mt-[clamp(130px,24dvh,202px)] flex flex-col items-center">
        <img
          alt=""
          className="student-3d-illustration h-[clamp(97px,14.6dvh,123px)] w-[clamp(95px,14.3dvh,121px)] object-contain"
          src={badgeImage}
        />
        <h1 className="m-0 mt-[clamp(12px,1.9dvh,16px)] text-center text-[20px] leading-[1.5] font-semibold">
          {t('my.documents.badgeTitle')}
        </h1>
        <p className="m-0 mt-[12px] text-center text-[13px] leading-[1.5] text-[#8B95A1]">
          {t('my.documents.badgeDescription').split('\n').map((line, index) => <span key={line}>{index > 0 && <br />}{line}</span>)}
        </p>
      </section>
      <button
        className="mt-auto h-[clamp(52px,6.75dvh,57px)] w-full rounded-[15px] border-0 bg-[#00B894] text-[clamp(17px,2.37dvh,20px)] leading-[1.5] font-medium text-[#F5F5F5]"
        type="button"
        onClick={onConfirm}
      >
        {t('common.confirm')}
      </button>
    </main>
  );
}
