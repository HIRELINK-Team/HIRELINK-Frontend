import chevronRightIcon from '../../assets/icons/student/my/chevron-right.svg';
import customerCenterMenuIcon from '../../assets/images/student/my/customer-center-menu-figma.png';
import documentMenuIcon from '../../assets/images/student/my/document-menu-figma.png';
import matchingConditionMenuIcon from '../../assets/images/student/my/matching-condition-menu.png';
import matchingConditionBadgeIcon from '../../assets/images/student/my/matching-condition-menu-figma.png';
import profileImage from '../../assets/images/student/my/profile.png';
import profileMenuIcon from '../../assets/images/student/my/profile-menu-figma.png';
import termsMenuIcon from '../../assets/images/student/my/terms-menu-figma.png';
import verifiedWorkConditionIllustration from '../../assets/images/student/my/verified-work-condition.png';
import withdrawalIcon from '../../assets/images/student/terms-privacy/withdrawal.png';
import { StudentBottomNavigation } from '../../components/student/navigation/StudentBottomNavigation';
import {
  STUDENT_MY_PRIMARY_MENUS,
  STUDENT_MY_PROGRESS_MOCK,
  STUDENT_MY_SECONDARY_MENUS,
} from '../../mocks/studentMy';
import type { StudentNavigationTab } from '../../types/studentHome';
import type { StudentMyMenu, StudentMyMenuId } from '../../types/studentMy';
import type { StudentProfileResponse } from '../../types/studentProfile';
import type { StudentMyDocumentStatus } from '../../hooks/useStudentMyDocumentStatus';
import { Trans, useTranslation } from 'react-i18next';

type StudentMyPageProps = {
  documentStatus?: StudentMyDocumentStatus & { retry: () => void };
  isBottomNavigationFixed?: boolean;
  onDocumentManagementClick?: () => void;
  onMatchingClick?: () => void;
  onLogoutClick?: () => void;
  onMenuClick?: (menuId: StudentMyMenuId) => void;
  onNotificationClick?: () => void;
  onProfileEditClick?: () => void;
  onSettingsClick?: () => void;
  onTabChange?: (tab: StudentNavigationTab) => void;
  onWorkConditionClick?: () => void;
  onWithdrawalClick?: () => void;
  studentProfile?: StudentProfileResponse | null;
  isLoggingOut?: boolean;
  logoutError?: string;
};

const PRIMARY_MENU_ICONS: Record<StudentMyMenuId, string | undefined> = {
  'personal-info': profileMenuIcon,
  documents: documentMenuIcon,
  'matching-conditions': matchingConditionMenuIcon,
  inquiry: undefined,
  'customer-center': undefined,
  terms: undefined,
};

const SECONDARY_MENU_ICONS: Record<StudentMyMenuId, string | undefined> = {
  'personal-info': undefined,
  documents: undefined,
  'matching-conditions': undefined,
  inquiry: undefined,
  'customer-center': customerCenterMenuIcon,
  terms: termsMenuIcon,
};

export default function StudentMyPage({
  isBottomNavigationFixed = false,
  onDocumentManagementClick,
  onMatchingClick,
  onLogoutClick,
  onMenuClick,
  onProfileEditClick,
  onTabChange,
  onWorkConditionClick,
  onWithdrawalClick,
  studentProfile,
  documentStatus,
  isLoggingOut = false,
  logoutError,
}: StudentMyPageProps) {
  const { t, i18n } = useTranslation();
  const isEnglish = i18n.resolvedLanguage === 'en';
  const profileName = studentProfile?.name || t('my.member');
  const badgeState = documentStatus?.badge;
  const completionState = documentStatus?.completion;
  const isBadgeIssued = badgeState
    ? badgeState.status === 'ready' && badgeState.value
    : Boolean(studentProfile?.hirelinkBadgeIssuedAt);
  const progress =
    completionState?.status === 'ready'
      ? completionState.value
      : documentStatus
        ? null
        : STUDENT_MY_PROGRESS_MOCK.percent;

  const handleMenuClick = (menu: StudentMyMenu) => {
    if (menu.id === 'documents') {
      onDocumentManagementClick?.();
    }

    onMenuClick?.(menu.id);
  };

  const handleDocumentClick = () => {
    onDocumentManagementClick?.();
    onMenuClick?.('documents');
  };

  return (
    <main
      className={`relative mx-auto w-full max-w-[390px] overflow-hidden bg-[#F5F5F5] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#191F28] ${
        isBottomNavigationFixed
          ? 'h-[844px]'
          : 'h-[1080px] px-6 pt-[62px] pb-[85px]'
      } text-[#1D1F20]`}
    >
      <div
        className={
          isBottomNavigationFixed
            ? 'h-full overflow-y-auto px-6 pt-[62px] pb-[130px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
            : 'contents'
        }
      >
        <header>
          <h1 className="m-0 text-[26px] leading-[1.5] font-semibold">
            {t('my.title')}
          </h1>
          <p className="m-0 text-[15px] leading-[1.5] text-[#909597]">
            {t('home.subtitle')}
          </p>
        </header>

        <section className="mt-[13px] flex items-center gap-[8px]">
          <button
            className="flex min-w-0 items-center gap-[8px] border-0 bg-transparent p-0 text-left"
            type="button"
            onClick={onProfileEditClick}
          >
            <img
              alt=""
              className={`size-[30px] rounded-full object-cover ${isBadgeIssued ? 'ring-1 ring-[#00B894]' : ''}`}
              src={studentProfile?.profileImageUrl || profileImage}
            />
            <span className="truncate text-[20px] leading-[1.5] font-semibold text-[#1D1F20]">
              {profileName}
            </span>
          </button>
          {isBadgeIssued ? (
            <img
              alt=""
              className="size-4 object-contain"
              src={matchingConditionBadgeIcon}
            />
          ) : null}
        </section>

        <section
          className={`relative mt-[13px] overflow-hidden rounded-[20px] bg-white shadow-[1px_1px_20px_rgba(0,0,0,0.04)] ${isBadgeIssued ? (isEnglish ? 'h-[243px]' : 'h-[223px]') : isEnglish ? 'h-[323px]' : 'h-[283px]'}`}
        >
          {badgeState && badgeState.status !== 'ready' ? (
            <div
              className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center"
              aria-live="polite"
            >
              <p>
                {t(
                  badgeState.status === 'loading'
                    ? 'my.documentStatusLoading'
                    : 'my.documentStatusError',
                )}
              </p>
              {badgeState.status === 'error' && (
                <button
                  type="button"
                  onClick={documentStatus?.retry}
                  className="rounded-[10px] bg-[#00B894] px-6 py-3 text-white"
                >
                  {t('my.documentStatusRetry')}
                </button>
              )}
            </div>
          ) : (
            <>
              {isBadgeIssued ? (
                <>
                  <img
                    alt=""
                    className="student-3d-illustration absolute top-[42px] left-[35px] h-[84px] w-[74px] object-contain"
                    src={verifiedWorkConditionIllustration}
                  />
                  <div className="absolute top-8 right-[22px] left-[125px]">
                    <h2 className="m-0 whitespace-pre-line text-[20px] leading-[1.5] font-semibold">
                      {t('my.workEligibilityCard.verifiedTitle')}
                    </h2>
                    <p className="m-0 mt-[7px] whitespace-pre-line text-[13px] leading-[1.5] text-[#909597]">
                      {t('my.workEligibilityCard.verifiedDescription')}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <img
                    alt=""
                    className="absolute top-[35px] left-[33px] size-[42px] object-contain"
                    src={matchingConditionMenuIcon}
                  />
                  <h2 className="absolute top-[25px] right-[22px] left-[100px] m-0 whitespace-pre-line text-[20px] leading-[1.5] font-bold">
                    {t('my.workEligibilityCard.pendingTitle')}
                  </h2>
                  <p className="absolute top-[100px] right-[22px] left-[22px] m-0 text-[13px] leading-[1.5] text-[#909597]">
                    <Trans
                      i18nKey="my.workEligibilityCard.pendingDescription"
                      components={{ strong: <strong className="font-bold" /> }}
                    />
                  </p>
                  <div
                    className={`absolute right-[22px] left-[22px] ${isEnglish ? 'top-[185px]' : 'top-[145px]'}`}
                  >
                    <p
                      className={`m-0 text-right leading-[1.5] font-semibold text-[#009376] ${progress === null ? 'text-[13px]' : 'text-[20px]'}`}
                    >
                      {progress !== null
                        ? `${progress}%`
                        : t(
                            completionState?.status === 'error'
                              ? 'my.documentStatusError'
                              : 'my.documentStatusLoading',
                          )}
                    </p>
                    {progress !== null && (
                      <div className="mt-[5px] h-[9px] overflow-hidden rounded-[40px] bg-[#B8EBDD]">
                        <div
                          className="h-full rounded-[40px] bg-[#00B894]"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    )}
                    {completionState?.status === 'error' && (
                      <button
                        type="button"
                        onClick={documentStatus?.retry}
                        className="mt-1 text-[13px] underline"
                      >
                        {t('my.documentStatusRetry')}
                      </button>
                    )}
                  </div>
                </>
              )}
              <button
                className="absolute right-6 bottom-[19px] left-6 h-[54px] rounded-[10px] border-0 bg-[#00B894] p-0 text-[17px] leading-[1.5] font-medium text-[#F5F5F5]"
                type="button"
                onClick={
                  isBadgeIssued
                    ? (onWorkConditionClick ?? onMatchingClick)
                    : handleDocumentClick
                }
              >
                {isBadgeIssued
                  ? t('my.workConditionCta')
                  : t('my.registerDocumentsCta')}
              </button>
            </>
          )}
        </section>

        <section className="-mx-6 mt-[25px] border-t border-[#E5E8EB]">
          {STUDENT_MY_PRIMARY_MENUS.map((menu) => (
            <button
              className="flex h-[79px] w-full items-center border-0 border-b border-[#E5E8EB] bg-transparent px-6 text-left"
              key={menu.id}
              type="button"
              onClick={() => handleMenuClick(menu)}
            >
              <img
                alt=""
                className="h-[52px] w-[53px] shrink-0 object-contain"
                src={PRIMARY_MENU_ICONS[menu.id]}
              />
              <span className="ml-[23px] min-w-0 flex-1">
                <span className="block text-[15px] leading-[1.5] font-semibold">
                  {t(`my.menu.${menu.id}.title`)}
                </span>
                <span className="mt-[2px] block text-[13px] leading-[1.5] text-[#909597]">
                  {t(`my.menu.${menu.id}.description`)}
                </span>
              </span>
              <img
                alt=""
                className="ml-3 h-[26px] w-[26px] -scale-x-100"
                src={chevronRightIcon}
              />
            </button>
          ))}
        </section>

        <section className="-mx-6 border-y border-[#E5E8EB] py-2">
          {STUDENT_MY_SECONDARY_MENUS.filter(
            (menu) => menu.id !== 'inquiry',
          ).map((menu) => (
            <button
              className="flex h-[43px] w-full items-center border-0 bg-transparent px-6 text-left"
              key={menu.id}
              type="button"
              onClick={() => handleMenuClick(menu)}
            >
              <img
                alt=""
                className="ml-1 h-[23px] w-[23px] shrink-0 object-contain"
                src={SECONDARY_MENU_ICONS[menu.id]}
              />
              <span className="ml-[13px] flex-1 text-[15px] leading-[1.5] text-[#909597]">
                {t(`my.menu.${menu.id}.title`)}
              </span>
              <img
                alt=""
                className="h-[26px] w-[26px] -scale-x-100"
                src={chevronRightIcon}
              />
            </button>
          ))}
          <button
            className="flex h-[43px] w-full items-center border-0 bg-transparent px-6 text-left text-[#909597]"
            type="button"
            onClick={onWithdrawalClick}
          >
            <img
              alt=""
              className="ml-1 h-[23px] w-[23px] shrink-0 object-contain"
              src={withdrawalIcon}
            />
            <span className="ml-[13px] flex-1 text-[15px] leading-[1.5]">
              {t('my.withdrawal')}
            </span>
            <img
              alt=""
              className="h-[26px] w-[26px] -scale-x-100"
              src={chevronRightIcon}
            />
          </button>
        </section>

        <button
          type="button"
          disabled={isLoggingOut}
          onClick={onLogoutClick}
          className="mt-[60px] flex h-[57px] w-full items-center justify-center rounded-[15px] border border-[#E05260] bg-transparent text-[20px] font-medium text-[#E05260] disabled:opacity-60"
        >
          {isLoggingOut ? t('studentLogout.pending') : t('my.logout')}
        </button>
        {logoutError ? (
          <p role="alert" className="mt-2 text-center text-sm text-[#E05260]">
            {logoutError}
          </p>
        ) : null}
      </div>

      {isBottomNavigationFixed ? (
        <div className="absolute right-0 bottom-0 left-0 z-10 h-[118px] bg-[#F5F5F5]" />
      ) : null}

      <StudentBottomNavigation
        activeTab="my"
        bottomOffset={isBottomNavigationFixed ? 36 : 22}
        isFixed={false}
        onTabChange={onTabChange}
      />
    </main>
  );
}
