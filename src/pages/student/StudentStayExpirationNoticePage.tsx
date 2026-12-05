import { useTranslation } from 'react-i18next';

import backIcon from '../../assets/icons/student/documents/back.svg';
import documentIcon from '../../assets/images/student/my/document-menu-figma.png';
import profileIcon from '../../assets/images/student/my/profile-menu-figma.png';
import type { StayExpirationNoticeState } from '../../utils/studentResidence';

type StudentStayExpirationNoticePageProps = {
  notice: StayExpirationNoticeState;
  visaCode: string | null;
  onBack: () => void;
  onUpdate: () => void;
  onInquiry: () => void;
};

export default function StudentStayExpirationNoticePage({
  notice,
  visaCode,
  onBack,
  onUpdate,
  onInquiry,
}: StudentStayExpirationNoticePageProps) {
  const { t } = useTranslation();
  const isExpired = notice.kind === 'expired';

  return (
    <main className="relative mx-auto flex min-h-[844px] w-full max-w-[390px] flex-col bg-[#F5F5F5] pb-[37px] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#1D1F20]">
      <button
        aria-label={t('common.back')}
        className="mt-[61px] ml-4 grid size-8 place-items-center border-0 bg-transparent"
        type="button"
        onClick={onBack}
      >
        <img alt="" className="h-4 w-2" src={backIcon} />
      </button>
      <header className="mt-9 px-6">
        <h1 className="m-0 text-[26px] leading-[1.5] font-semibold whitespace-pre-line">
          {t(`stayExpiration.${notice.kind}Title`, {
            days: notice.remainingDays,
          })}
        </h1>
        <p className="mt-[11px] text-[15px] leading-[1.5] whitespace-pre-line text-[#939393]">
          {t(
            isExpired
              ? 'stayExpiration.expiredDescription'
              : 'stayExpiration.expiringDescription',
          )}
        </p>
      </header>

      {isExpired ? (
        <section
          className="mt-6 px-6"
          aria-labelledby="stay-restrictions-title"
        >
          <h2
            id="stay-restrictions-title"
            className="flex items-center gap-[6px] text-[20px] leading-[1.5] font-semibold"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-[25px] shrink-0"
              fill="none"
            >
              <path
                d="M12 2 3 5v6c0 5.5 4 9 9 11 5-2 9-5.5 9-11V5l-9-3Z"
                fill="#00B894"
              />
              <path
                d="M9 11V8a3 3 0 0 1 6 0v3"
                stroke="white"
                strokeWidth="2"
              />
              <rect x="7.5" y="10" width="9" height="8" rx="1.5" fill="white" />
              <circle cx="12" cy="13" r="1.25" fill="#00B894" />
              <path d="M12 13v3" stroke="#00B894" strokeWidth="1.5" />
            </svg>
            {t('stayExpiration.restrictedFeatures')}
          </h2>
          <ul className="mt-[15px] grid list-none gap-[10px] p-0">
            {(
              [
                ['applications', documentIcon],
                ['profileVisibility', profileIcon],
              ] as const
            ).map(([key, icon]) => (
              <li
                key={key}
                className="flex min-h-[65px] items-center gap-6 rounded-[20px] bg-[#E6E8E9] px-[25px] py-[9px] text-[15px] leading-[1.5] font-medium"
              >
                <img
                  alt=""
                  className="size-[46px] shrink-0 object-contain"
                  src={icon}
                />
                {t(`stayExpiration.${key}`)}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <dl className="mt-[67px] border-y border-[#E5E8EB] text-[17px] leading-[1.5]">
          <div className="grid min-h-[59px] grid-cols-[102px_minmax(0,1fr)] items-center border-b border-[#E5E8EB] px-6 py-3">
            <dt className="text-[#909597]">{t('stayExpiration.visa')}</dt>
            <dd className="font-medium">{visaCode || t('my.notRegistered')}</dd>
          </div>
          <div className="grid min-h-[59px] grid-cols-[102px_minmax(0,1fr)] items-center px-6 py-3">
            <dt className="text-[#909597]">
              {t('stayExpiration.expirationDate')}
            </dt>
            <dd className="font-medium">
              {notice.stayExpirationDate.replaceAll('-', '.')}
            </dd>
          </div>
        </dl>
      )}

      <div className="mt-auto grid gap-[10px] px-6 pt-8">
        <button
          type="button"
          onClick={onUpdate}
          className="min-h-[57px] rounded-[15px] border-0 bg-[#00B894] px-4 py-3 text-[20px] leading-[1.5] font-medium text-[#F5F5F5]"
        >
          {t(
            isExpired
              ? 'stayExpiration.registerDocuments'
              : 'stayExpiration.updateExpirationDate',
          )}
        </button>
        {isExpired && (
          <button
            type="button"
            onClick={onInquiry}
            className="min-h-[57px] rounded-[15px] border-0 bg-[#B8EBDD] px-4 py-3 text-[20px] leading-[1.5] font-medium text-[#006E59]"
          >
            {t('stayExpiration.inquiry')}
          </button>
        )}
      </div>
    </main>
  );
}
