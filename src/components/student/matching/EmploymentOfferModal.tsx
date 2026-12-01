import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import offerIllustration from '../../../assets/images/student/matching/offer-illustration.png';
import backIcon from '../../../assets/icons/student/matching/offer-back.svg';

type EmploymentOfferModalProps = {
  companyName: string;
  jobTitle: string;
  error?: string;
  isConfirming?: boolean;
  onClose: () => void;
};

export function EmploymentOfferModal({
  companyName,
  jobTitle,
  error,
  isConfirming = false,
  onClose,
}: EmploymentOfferModalProps) {
  const { t } = useTranslation();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/66 backdrop-blur-[14.35px]">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="employment-offer-title"
        className="relative mx-auto min-h-[min(844px,100dvh)] w-full max-w-[390px] px-6 pt-[112px] pb-10 font-['Pretendard',sans-serif] tracking-[-0.02em] text-[#F5F5F5]"
      >
        <button
          aria-label={t('matching.closeOffer')}
          className="absolute top-[60px] left-6 grid size-8 place-items-center"
          disabled={isConfirming}
          type="button"
          onClick={onClose}
        >
          <img alt="" src={backIcon} />
        </button>
        <h2
          id="employment-offer-title"
          className="m-0 text-[26px] leading-[1.5] font-semibold"
        >
          {t('matching.offerReceivedTitle')}
        </h2>
        <div className="relative mx-auto mt-[55px] h-[329px] w-[271px] overflow-hidden rounded-[30px] bg-gradient-to-t from-[rgba(206,255,246,0.92)] to-[rgba(0,209,168,0.92)] text-center text-[#004A3B]">
          <img
            alt=""
            className="absolute top-[57px] left-1/2 size-[145px] -translate-x-1/2 object-contain"
            src={offerIllustration}
          />
          <p className="absolute top-[218px] right-4 left-4 m-0 truncate text-[22px] leading-[1.5] font-semibold">
            {companyName}
          </p>
          <p className="absolute top-[254px] right-4 left-4 m-0 truncate text-[15px] leading-[1.5] font-medium">
            {t('matching.offerRole', { title: jobTitle })}
          </p>
        </div>
        <p className="mt-[29px] mb-0 text-center text-[20px] leading-[1.5] font-semibold">
          {t('matching.offerReceivedDescription', { companyName })}
        </p>
        <p className="mt-[7px] mb-0 text-center text-[13px] leading-[1.5]">
          {t('matching.offerReceivedNotice')}
        </p>
        {error && (
          <p role="alert" className="mt-4 text-center text-sm">
            {error}
          </p>
        )}
        <button
          className="mt-[80px] h-16 w-full rounded-[15px] border border-white/30 bg-white/15 text-[20px] font-medium disabled:opacity-60"
          disabled={isConfirming}
          type="button"
          onClick={onClose}
        >
          {t('matching.closeOffer')}
        </button>
      </section>
    </div>,
    document.body,
  );
}
