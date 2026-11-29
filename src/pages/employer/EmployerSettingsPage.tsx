import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ConfirmModal from '../../components/common/ConfirmModal';
import { useAuth } from '../../hooks/useAuth';

function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-6 text-[#b3b8b9]"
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
      <h2 className="mb-3 text-sm font-medium text-[#55595b]">{title}</h2>
      <div className="overflow-hidden rounded-xl border border-[#e6e8e9] bg-white">
        {children}
      </div>
    </section>
  );
}

function EmployerSettingsPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [logoutError, setLogoutError] = useState(false);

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
    <div className="mx-auto w-full max-w-[640px] pt-[51px] pb-16">
      <h1 className="text-[28px] leading-[1.25] font-semibold tracking-[-0.56px] text-[#1d1f20]">
        설정
      </h1>

      <div className="mt-10 space-y-8">
        <SettingsSection title="고객지원">
          <Link
            to="/employer/settings/inquiry"
            className="flex h-14 items-center justify-between border-b border-[#f3f4f4] px-6 text-base font-medium text-[#1d1f20] hover:bg-[#fafafa]"
          >
            개발자에게 문의하기 <ChevronIcon />
          </Link>
          <Link
            to="/employer/settings/terms"
            className="flex h-14 items-center justify-between px-6 text-base font-medium text-[#1d1f20] hover:bg-[#fafafa]"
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
            className="flex h-14 w-full cursor-pointer items-center justify-between border-b border-[#f3f4f4] px-6 text-left transition-colors hover:bg-[#fafafa] disabled:cursor-wait"
          >
            <span className="text-base font-medium text-[#1d1f20]">
              {isLoggingOut ? '로그아웃 중' : '로그아웃'}
            </span>
            <ChevronIcon />
          </button>
          <Link
            to="/employer/settings/withdrawal"
            className="flex h-14 items-center justify-between px-6 text-base text-[#707577] hover:bg-[#fafafa]"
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
    </div>
  );
}

export default EmployerSettingsPage;
