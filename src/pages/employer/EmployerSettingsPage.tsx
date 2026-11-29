import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import ConfirmModal from '../../components/common/ConfirmModal';
import { useAuth } from '../../hooks/useAuth';

const LANGUAGE_STORAGE_KEY = 'hirelink.employer.language';
type EmployerLanguage = 'ko' | 'en';
const LANGUAGE_OPTIONS: ReadonlyArray<readonly [EmployerLanguage, string]> = [
  ['ko', '한국어'],
  ['en', 'English'],
];

function getSavedLanguage(): EmployerLanguage {
  try {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY) === 'en' ? 'en' : 'ko';
  } catch {
    return 'ko';
  }
}

function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5 text-[#70737c]"
      fill="none"
    >
      <path
        d="m9 6 6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SettingsSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold text-[#70737c]">{title}</h2>
      <div className="overflow-hidden rounded-xl border border-[#e1e2e4] bg-white">
        {children}
      </div>
    </section>
  );
}

function EmployerSettingsPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [notificationSettings, setNotificationSettings] = useState({
    newApplicants: true,
    offerAccepted: false,
    visaExpiry: false,
  });
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const [showLanguage, setShowLanguage] = useState(false);
  const [language, setLanguage] = useState<EmployerLanguage>(getSavedLanguage);
  const [selectedLanguage, setSelectedLanguage] = useState(language);

  const handleLanguageSave = () => {
    setLanguage(selectedLanguage);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, selectedLanguage);
    } catch {
      // Keep the selected language for this session if storage is blocked.
    }
    setShowLanguage(false);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      await logout();
      navigate('/employer/login', { replace: true });
    } catch {
      setLogoutError(true);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[640px] pt-[45px] pb-16">
      <h1 className="text-[28px] leading-[1.25] font-semibold tracking-[-0.56px] text-[#1d1f20]">
        설정
      </h1>

      <div className="mt-8 space-y-8">
        <SettingsSection title="계정">
          <Link
            to="/employer/settings/account"
            className="flex h-14 items-center justify-between border-b border-[#f2f3f5] px-6 text-[15px] font-medium text-[#171719] transition-colors hover:bg-[#fafafa]"
          >
            <span>계정 정보 관리</span>
            <ChevronIcon />
          </Link>
        </SettingsSection>

        <SettingsSection title="알림">
          {[
            ['newApplicants', '신규 지원자 알림'],
            ['offerAccepted', '채용 제안 수락 관련 알림'],
            ['visaExpiry', '비자 자격 만료 알림'],
          ].map(([key, label]) => (
            <div
              key={key}
              className="flex h-14 items-center justify-between border-b border-[#f2f3f5] px-6 last:border-b-0"
            >
              <span className="text-[15px] font-medium text-[#171719]">
                {label}
              </span>
              <ToggleSwitch
                checked={
                  notificationSettings[key as keyof typeof notificationSettings]
                }
                onChange={(checked) =>
                  setNotificationSettings((current) => ({
                    ...current,
                    [key]: checked,
                  }))
                }
                ariaLabel={`${label} ${
                  notificationSettings[key as keyof typeof notificationSettings]
                    ? '끄기'
                    : '켜기'
                }`}
              />
            </div>
          ))}
        </SettingsSection>

        <SettingsSection title="서비스">
          <button
            type="button"
            onClick={() => {
              setSelectedLanguage(language);
              setShowLanguage(true);
            }}
            className="flex h-14 w-full items-center justify-between px-6 text-[15px] font-medium text-[#171719] hover:bg-[#fafafa]"
          >
            <span>언어</span>
            <span className="flex items-center gap-2 text-sm text-[#70737c]">
              {language === 'en' ? 'English' : '한국어'} <ChevronIcon />
            </span>
          </button>
        </SettingsSection>

        <SettingsSection title="고객지원">
          <Link
            to="/employer/settings/faq"
            className="flex h-14 items-center justify-between border-b border-[#f2f3f5] px-6 text-[15px] font-medium hover:bg-[#fafafa]"
          >
            자주 묻는 질문 <ChevronIcon />
          </Link>
          <Link
            to="/employer/settings/inquiry"
            className="flex h-14 items-center justify-between border-b border-[#f2f3f5] px-6 text-[15px] font-medium hover:bg-[#fafafa]"
          >
            개발자에게 문의하기 <ChevronIcon />
          </Link>
          <Link
            to="/employer/settings/terms"
            className="flex h-14 items-center justify-between px-6 text-[15px] font-medium hover:bg-[#fafafa]"
          >
            약관 및 개인정보 <ChevronIcon />
          </Link>
        </SettingsSection>

        <SettingsSection title="계정 관리">
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={() => {
              setLogoutError(false);
              setShowLogout(true);
            }}
            className="flex h-14 w-full cursor-pointer items-center justify-between border-b border-[#f2f3f5] px-6 text-left transition-colors hover:bg-[#fafafa] disabled:cursor-wait"
          >
            <span className="text-[15px] font-medium text-[#171719]">
              {isLoggingOut ? '로그아웃 중' : '로그아웃'}
            </span>
            <ChevronIcon />
          </button>
          <Link
            to="/employer/settings/withdrawal"
            className="flex h-14 items-center justify-between px-6 text-[15px] font-medium text-[#707577] hover:bg-[#fafafa]"
          >
            회원 탈퇴 <ChevronIcon />
          </Link>
        </SettingsSection>
      </div>
      {showLogout && (
        <ConfirmModal
          title="로그아웃할까요?"
          cancelLabel="취소"
          confirmLabel={isLoggingOut ? '로그아웃 중' : '로그아웃'}
          onCancel={() => setShowLogout(false)}
          onConfirm={() => void handleLogout()}
          isCancelDisabled={isLoggingOut}
          isConfirmDisabled={isLoggingOut}
        >
          <p className="mt-3 text-sm text-[#707577]">
            다시 로그인하면 이어서 사용할 수 있어요
          </p>
          {logoutError && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              로그아웃하지 못했어요. 다시 시도해 주세요.
            </p>
          )}
        </ConfirmModal>
      )}
      {showLanguage && (
        <ConfirmModal
          title="언어"
          cancelLabel="취소"
          confirmLabel="저장하기"
          onCancel={() => setShowLanguage(false)}
          onConfirm={handleLanguageSave}
        >
          <p className="mt-3 text-sm text-[#707577]">
            화면에 표시되는 언어를 선택하세요. 사업주 화면의 번역은 준비
            중입니다.
          </p>
          <div className="mt-5 space-y-2">
            {LANGUAGE_OPTIONS.map(([value, label]) => (
              <label
                key={value}
                className={`flex h-14 cursor-pointer items-center gap-3 rounded-xl border px-5 ${selectedLanguage === value ? 'border-[#00b894]' : 'border-[#e1e2e4]'}`}
              >
                <input
                  type="radio"
                  name="language"
                  value={value}
                  checked={selectedLanguage === value}
                  onChange={() => setSelectedLanguage(value)}
                  className="size-4 shrink-0 appearance-none rounded-full border border-[#b3b8b9] bg-white checked:border-[#00b894] checked:bg-[#00b894] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00b894]"
                />
                {label}
              </label>
            ))}
          </div>
        </ConfirmModal>
      )}
    </div>
  );
}

export default EmployerSettingsPage;
