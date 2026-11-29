import { useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { createDeveloperInquiry } from '../../api/developerInquiries';
import { getApiErrorStatus } from '../../api/errors';
import { IS_DEMO_MODE } from '../../config/demoMode';

import backIcon from '../../assets/icons/student/customer-center-back.svg';
import chevronIcon from '../../assets/icons/student/customer-center-chevron.svg';

type StudentDeveloperInquiryPageProps = {
  initialEmail?: string;
  onBack: () => void;
};

const INQUIRY_TYPES = {
  usage: '사용 방법',
  problem: '오류 신고',
  other: '기타 문의',
} as const;
type InquiryType = keyof typeof INQUIRY_TYPES;
let inquiryRequestPending = false;

export default function StudentDeveloperInquiryPage({
  initialEmail = '',
  onBack,
}: StudentDeveloperInquiryPageProps) {
  const { t } = useTranslation();
  const [inquiryType, setInquiryType] = useState<InquiryType>('usage');
  const [editedEmail, setEditedEmail] = useState<string | null>(null);
  const email = editedEmail ?? initialEmail;
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const pending = useRef(false);
  const completed = useRef(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current || completed.current) return;
    if (inquiryRequestPending) {
      setErrorMessage(t('studentInquiry.errors.busy'));
      return;
    }
    const replyEmail = email.trim();
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (
      !replyEmail ||
      replyEmail.length > 255 ||
      !trimmedTitle ||
      !trimmedContent ||
      !(inquiryType in INQUIRY_TYPES)
    ) {
      setErrorMessage(t('studentInquiry.errors.required'));
      return;
    }
    pending.current = true;
    inquiryRequestPending = true;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      if (!IS_DEMO_MODE) {
        await createDeveloperInquiry({
          replyEmail,
          inquiryType: INQUIRY_TYPES[inquiryType],
          title: trimmedTitle,
          content: trimmedContent,
        });
      }
      completed.current = true;
      setSubmitted(true);
    } catch (error) {
      const status = getApiErrorStatus(error);
      const key =
        status === 400
          ? 'invalid'
          : status === 401
            ? 'unauthorized'
            : status === 403
              ? 'forbidden'
              : 'failure';
      setErrorMessage(t(`studentInquiry.errors.${key}`));
    } finally {
      pending.current = false;
      inquiryRequestPending = false;
      setIsSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex h-dvh w-full max-w-[390px] flex-col bg-[#F5F5F5] px-6 pt-[61px] pb-[max(37px,env(safe-area-inset-bottom))] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#1D1F20]">
      <button
        aria-label={t('common.back')}
        className="-ml-[10px] grid size-8 shrink-0 place-items-center border-0 bg-transparent p-0"
        type="button"
        disabled={isSubmitting}
        onClick={onBack}
      >
        <img alt="" className="h-4 w-2" src={backIcon} />
      </button>

      <h1 className="m-0 mt-[19px] text-[26px] leading-[1.5] font-semibold">
        {t('studentInquiry.title')}
      </h1>

      <form
        className="mt-[39px] flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void handleSubmit(event)}
      >
        <div className="flex flex-col gap-[10px]">
          <label
            className="block text-[15px] leading-[1.5]"
            htmlFor="inquiry-type"
          >
            {t('studentInquiry.type')}
          </label>
          <div className="relative">
            <select
              className="h-[56px] w-full appearance-none rounded-[15px] border-[0.7px] border-[#B3B8B9] bg-transparent px-6 pr-12 text-[17px] leading-[1.5] text-[#1D1F20] outline-none"
              id="inquiry-type"
              value={inquiryType}
              disabled={isSubmitting || submitted}
              onChange={(event) => {
                const value = event.target.value;
                if (Object.hasOwn(INQUIRY_TYPES, value))
                  setInquiryType(value as InquiryType);
              }}
            >
              <option value="usage">{t('studentInquiry.usage')}</option>
              <option value="problem">{t('studentInquiry.problem')}</option>
              <option value="other">{t('studentInquiry.other')}</option>
            </select>
            <img
              alt=""
              className="pointer-events-none absolute top-1/2 right-6 h-[14px] w-[7px] -translate-y-1/2 rotate-90"
              src={chevronIcon}
            />
          </div>

          <label
            className="block text-[15px] leading-[1.5]"
            htmlFor="inquiry-email"
          >
            {t('studentInquiry.email')}
          </label>
          <input
            className="h-[56px] w-full rounded-[15px] border-0 bg-[#D3D6D7] px-6 text-[17px] leading-[1.5] text-[#55595B] outline-none placeholder:text-[#909597]"
            id="inquiry-email"
            placeholder={t('studentInquiry.emailPlaceholder')}
            maxLength={255}
            disabled={isSubmitting || submitted}
            required
            type="email"
            value={email}
            onChange={(event) => setEditedEmail(event.target.value)}
          />

          <label
            className="block text-[15px] leading-[1.5]"
            htmlFor="inquiry-title"
          >
            {t('studentInquiry.subject')}
          </label>
          <input
            className="h-[56px] w-full rounded-[15px] border-[0.7px] border-[#B3B8B9] bg-transparent px-6 text-[17px] leading-[1.5] text-[#1D1F20] outline-none placeholder:text-[#B3B8B9]"
            id="inquiry-title"
            maxLength={100}
            placeholder={t('studentInquiry.subjectPlaceholder')}
            disabled={isSubmitting || submitted}
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />

          <label
            className="block text-[15px] leading-[1.5]"
            htmlFor="inquiry-content"
          >
            {t('studentInquiry.content')}
          </label>
          <textarea
            className="h-[176px] w-full resize-none rounded-[15px] border-[0.7px] border-[#B3B8B9] bg-transparent px-6 py-[14px] text-[17px] leading-[1.5] text-[#1D1F20] outline-none placeholder:text-[#B3B8B9]"
            id="inquiry-content"
            maxLength={2000}
            placeholder={t('studentInquiry.contentPlaceholder')}
            disabled={isSubmitting || submitted}
            required
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
        </div>

        {errorMessage && (
          <p role="alert" className="m-0 mt-2 text-[13px] text-[#E05260]">
            {errorMessage}
          </p>
        )}
        {submitted && (
          <p role="status" className="m-0 mt-2 text-[13px] text-[#009376]">
            {t(
              IS_DEMO_MODE
                ? 'studentInquiry.demoSuccess'
                : 'studentInquiry.success',
            )}
          </p>
        )}
        <div className="mt-auto grid grid-cols-2 gap-3 pt-6">
          <button
            className="h-[57px] rounded-[15px] border-0 bg-[#B8EBDD] text-[20px] leading-[1.5] font-medium text-[#006E59]"
            type="button"
            disabled={isSubmitting}
            onClick={onBack}
          >
            {submitted ? t('studentInquiry.back') : t('studentInquiry.cancel')}
          </button>
          <button
            className="h-[57px] rounded-[15px] border-0 bg-[#00B894] text-[20px] leading-[1.5] font-medium text-[#F5F5F5] disabled:opacity-50"
            type="submit"
            disabled={isSubmitting || submitted}
          >
            {isSubmitting
              ? t('studentInquiry.submitting')
              : t('studentInquiry.submit')}
          </button>
        </div>
      </form>
    </main>
  );
}
