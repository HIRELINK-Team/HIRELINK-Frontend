import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getApiErrorResponse, getApiErrorStatus } from '../../api/errors';
import backIcon from '../../assets/icons/student/documents/back.svg';

const notices = ['notice1', 'notice2', 'notice3', 'notice4'] as const;
const reasons = ['reason1', 'reason2', 'reason3', 'reason4'] as const;

function WithdrawalCheckbox({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <span className="relative mt-0.5 size-5 shrink-0">
      <input
        className="peer m-0 size-5 cursor-pointer appearance-none rounded-[6px] border border-[rgba(112,115,124,0.32)] bg-white checked:border-[#00B894] checked:bg-[#00B894] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00B894]"
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden size-5 text-white peer-checked:block"
        viewBox="0 0 20 20"
        fill="none"
      >
        <path
          d="m4.5 10 3.5 3.5 7.5-7"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export default function StudentWithdrawalPage({
  onBack,
  onConfirm,
}: {
  onBack: () => void;
  onConfirm: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pending = useRef(false);

  const handleConfirm = async () => {
    if (!agreed || pending.current) return;
    pending.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onConfirm();
    } catch (error) {
      const code = getApiErrorResponse(error)?.code;
      const status = getApiErrorStatus(error);
      const key =
        code === 'SOCIAL_REAUTH_REQUIRED'
          ? 'reauth'
          : code === 'WITHDRAWAL_NOT_CONFIGURED'
            ? 'unavailable'
            : status === 400
              ? 'invalid'
              : status === 401
                ? 'unauthorized'
                : status === 403
                  ? 'forbidden'
                  : 'failure';
      setErrorMessage(t(`studentWithdrawal.errors.${key}`));
    } finally {
      pending.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative mx-auto h-[844px] w-full max-w-[390px] overflow-hidden bg-[#F5F5F5] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#1D1F20]">
      <div className="h-full overflow-y-auto px-6 pt-[61px] pb-[120px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          aria-label={t('common.back')}
          className="-ml-[10px] grid size-8 place-items-center border-0 bg-transparent p-0"
          type="button"
          onClick={onBack}
        >
          <img alt="" className="h-4 w-2" src={backIcon} />
        </button>
        <h1 className="m-0 mt-2 text-[26px] leading-[1.5] font-semibold">
          {t('studentWithdrawal.title')}
        </h1>
        <p className="m-0 mt-2 text-[13px] leading-[1.5] text-[#55595B]">
          {t('studentWithdrawal.intro')}
        </p>

        <div className="mt-6 space-y-3 rounded-[12px] bg-white p-4 shadow-[1px_1px_20px_rgba(0,0,0,0.04)]">
          {notices.map((notice) => (
            <div className="flex items-start gap-2" key={notice}>
              <span
                aria-hidden="true"
                className="mt-[3px] grid size-[14px] shrink-0 place-items-center rounded-full bg-[#3182F6] text-[11px] leading-none font-bold text-white"
              >
                i
              </span>
              <p className="m-0 text-[13px] leading-[1.5] text-[#55595B]">
                {t(`studentWithdrawal.${notice}`)}
              </p>
            </div>
          ))}
        </div>

        <section className="mt-6">
          <h2 className="m-0 text-[15px] leading-[1.5] font-semibold">
            {t('studentWithdrawal.reasons')}
          </h2>
          <p className="m-0 mt-1 text-[13px] text-[#55595B]">
            {t('studentWithdrawal.reasonsNotSent')}
          </p>
          <div className="mt-3 flex flex-col gap-5 rounded-[15px] bg-white p-5 shadow-[1px_1px_10px_rgba(0,0,0,0.04)]">
            {reasons.map((reason) => (
              <label
                className="flex items-start gap-3 text-[15px] leading-[1.5] font-medium"
                key={reason}
              >
                <WithdrawalCheckbox
                  checked={selectedReasons.includes(reason)}
                  onChange={(checked) =>
                    setSelectedReasons((current) =>
                      checked
                        ? [...current, reason]
                        : current.filter((item) => item !== reason),
                    )
                  }
                />
                {t(`studentWithdrawal.${reason}`)}
              </label>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <h2 className="m-0 text-[15px] leading-[1.5] font-semibold">
            {t('studentWithdrawal.consent')}
          </h2>
          <div className="mt-3 flex flex-col gap-5 rounded-[15px] bg-white p-5 shadow-[1px_1px_10px_rgba(0,0,0,0.04)]">
            <label className="flex items-start gap-3 text-[15px] leading-[1.5] font-medium">
              <WithdrawalCheckbox checked={agreed} onChange={setAgreed} />
              {t('studentWithdrawal.requiredConsent')}
            </label>
          </div>
        </section>
      </div>

      <div className="absolute right-0 bottom-0 left-0 bg-[#F5F5F5] px-6 pt-3 pb-[34px]">
        <button
          className="h-[54px] w-full rounded-[15px] border-0 bg-[#E05260] text-[17px] font-medium text-white disabled:opacity-50"
          type="button"
          disabled={!agreed}
          onClick={() => setShowConfirm(true)}
        >
          {t('studentWithdrawal.confirm')}
        </button>
      </div>

      {showConfirm && (
        <div
          className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 px-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="withdrawal-confirm-title"
        >
          <div className="w-full rounded-[20px] bg-[#F5F5F5] px-6 pt-7 pb-6">
            <h2
              id="withdrawal-confirm-title"
              className="m-0 text-[22px] leading-[1.5] font-semibold"
            >
              {t('studentWithdrawal.confirmTitle')}
            </h2>
            <p className="m-0 mt-4 text-[13px] leading-[1.5] text-[#55595B]">
              {t('studentWithdrawal.confirmDescription')}
            </p>
            {errorMessage && (
              <p role="alert" className="m-0 mt-3 text-[13px] text-[#E05260]">
                {errorMessage}
              </p>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                className="h-[54px] rounded-[15px] border border-[#DADDE0] bg-white text-[17px] font-medium"
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setShowConfirm(false);
                  setErrorMessage(null);
                }}
              >
                {t('studentWithdrawal.cancel')}
              </button>
              <button
                className="h-[54px] rounded-[15px] border-0 bg-[#E05260] text-[17px] font-medium text-white disabled:opacity-50"
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleConfirm()}
              >
                {isSubmitting
                  ? t('studentWithdrawal.submitting')
                  : t('studentWithdrawal.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
