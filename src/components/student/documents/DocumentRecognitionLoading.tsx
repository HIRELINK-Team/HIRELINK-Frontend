import { useTranslation } from 'react-i18next';
import backIcon from '../../../assets/icons/student/documents/recognition-back.svg';
import spinnerIcon from '../../../assets/icons/student/documents/recognition-spinner.svg';

export type DocumentRecognitionKind =
  'registration' | 'enrollment' | 'transcript' | 'topik';

type DocumentRecognitionLoadingProps = {
  documentKind: DocumentRecognitionKind;
  onBack?: () => void;
};

export function DocumentRecognitionLoading({
  documentKind,
  onBack,
}: DocumentRecognitionLoadingProps) {
  const { t } = useTranslation();

  return (
    <main
      aria-busy="true"
      className="relative mx-auto min-h-dvh w-full max-w-[430px] bg-[#F5F5F5] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em]"
    >
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label={t('common.back')}
          className="absolute top-[7.2dvh] left-4 grid size-8 place-items-center min-[375px]:left-[14px] min-[420px]:left-[18px]"
        >
          <img src={backIcon} alt="" />
        </button>
      )}
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center px-6 pt-[36.73dvh] pb-10 text-center"
      >
        <div
          aria-hidden="true"
          className="flex size-[88px] items-center justify-center"
        >
          <img
            src={spinnerIcon}
            alt=""
            className="animate-spin motion-reduce:animate-none"
          />
        </div>
        <h1 className="mt-[34px] text-[22px] leading-[1.5] font-semibold text-[#1D1F20]">
          {t(`documentRecognition.${documentKind}`)
            .split('\n')
            .map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
        </h1>
        <p className="mt-[7px] text-[13px] leading-[1.5] font-normal text-[#909597]">
          {t('documentRecognition.wait')}
        </p>
      </div>
    </main>
  );
}
