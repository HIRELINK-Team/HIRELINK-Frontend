import axios from 'axios';
import { useState } from 'react';

import backIcon from '../../assets/icons/student/entry-email-back.svg';
import googleIcon from '../../assets/images/student/entry/google.png';
import hirelinkLogoIcon from '../../assets/images/student/entry/hirelink-logo-mint.svg';
import hirelinkWordmark from '../../assets/images/student/entry/hirelink-wordmark.svg';
import kakaoIcon from '../../assets/images/student/entry/kakao.png';
import type { ApiErrorResponse, EmailLoginRequest } from '../../types/auth';

type SocialProvider = 'google' | 'kakao';

type StudentEmailLoginPageProps = {
  onBack: () => void;
  onLogin: (request: EmailLoginRequest) => Promise<void> | void;
  onSignup: () => void;
  onSocialLogin: (provider: SocialProvider) => void;
};

/** Renders the student email-login view used from entry onboarding. */
export default function StudentEmailLoginPage({
  onBack,
  onLogin,
  onSignup,
  onSocialLogin,
}: StudentEmailLoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading) return;

    setErrorMessage(null);
    setIsLoading(true);

    try {
      await onLogin({ email, password });
    } catch (error: unknown) {
      const responseMessage = axios.isAxiosError<ApiErrorResponse>(error)
        ? error.response?.data.message
        : undefined;

      const isLocalLoginForbidden =
        axios.isAxiosError<ApiErrorResponse>(error) &&
        error.response?.status === 403 &&
        error.response.data?.code === 'FORBIDDEN';
      setErrorMessage(
        isLocalLoginForbidden
          ? '이메일 로그인은 허용된 계정만 이용할 수 있어요. 소셜 로그인을 이용해 주세요.'
          : (responseMessage ??
              (error instanceof Error && !axios.isAxiosError(error)
                ? error.message
                : '로그인에 실패했어요. 잠시 후 다시 시도해주세요.')),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
    setErrorMessage(null);
  };

  const handlePasswordChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(event.target.value);
    setErrorMessage(null);
  };

  return (
    <main className="relative mx-auto h-[min(844px,100dvh)] w-[390px] max-w-none overflow-hidden bg-[#F5F5F5] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#191F28]">
      <button
        aria-label="뒤로가기"
        className="absolute top-[61px] left-[18px] z-10 size-8 border-0 bg-transparent p-0"
        type="button"
        onClick={onBack}
      >
        <img
          alt=""
          className="absolute top-[6.667px] left-[6.667px] h-[18.667px] w-[10.667px]"
          src={backIcon}
        />
      </button>

      <div className="absolute inset-0 translate-y-[min(0px,calc(100dvh-776px))]">
        <div className="absolute top-[175px] left-1/2 h-[28px] w-[158px] -translate-x-1/2">
          <img
            alt=""
            className="absolute top-[1px] left-0 h-[26px] w-[27px]"
            src={hirelinkLogoIcon}
          />
          <img
            alt="HIRELINK"
            className="absolute top-[6px] left-[35px] h-[16px] w-[123px]"
            src={hirelinkWordmark}
            style={{
              filter:
                'brightness(0) saturate(100%) invert(50%) sepia(90%) saturate(550%) hue-rotate(119deg) brightness(88%) contrast(101%)',
            }}
          />
        </div>

        <form onSubmit={handleSubmit}>
          <label className="absolute top-[299px] right-[25px] left-[25px] block h-16">
            <span className="sr-only">이메일 아이디</span>
            <input
              autoComplete="email"
              className="h-full w-full rounded-[15px] border-0 bg-[#E5E8EB] px-[25px] text-[20px] leading-[1.5] outline-none placeholder:text-[#8B95A1]"
              placeholder="이메일 아이디 입력"
              type="email"
              value={email}
              onChange={handleEmailChange}
            />
          </label>
          <label className="absolute top-[372px] right-[25px] left-[25px] block h-16">
            <span className="sr-only">비밀번호</span>
            <input
              autoComplete="current-password"
              className="h-full w-full rounded-[15px] border-0 bg-[#E5E8EB] px-[25px] text-[20px] leading-[1.5] outline-none placeholder:text-[#8B95A1]"
              placeholder="비밀번호 입력"
              type="password"
              value={password}
              onChange={handlePasswordChange}
            />
          </label>
          <button
            className="absolute top-[457px] right-[25px] left-[25px] h-16 rounded-[35px] border-0 bg-[#00B894] text-[20px] leading-[1.5] font-medium text-[#F5F5F5]"
            disabled={isLoading}
            type="submit"
          >
            {isLoading ? '로그인 중...' : '로그인'}
          </button>
          {errorMessage && (
            <p
              className="absolute top-[527px] right-[25px] left-[25px] m-0 text-center text-[13px] leading-5 text-[#E05260]"
              role="alert"
            >
              {errorMessage}
            </p>
          )}
        </form>

        <div
          aria-hidden="true"
          className="absolute top-[559px] right-[25px] left-[25px] h-5"
        >
          <div className="absolute top-[9px] left-0 h-px w-[41.47%] bg-[#8B95A1]" />
          <span className="absolute left-1/2 -translate-x-1/2 text-[15px] leading-normal text-[#8B95A1]">
            또는
          </span>
          <div className="absolute top-[9px] right-0 h-px w-2/5 bg-[#8B95A1]" />
        </div>

        <button
          aria-label="Google로 계속하기"
          className="absolute top-[600px] left-[calc(50%-73px)] size-[43px] rounded-full border-0 bg-[#E5E8EB] p-0"
          type="button"
          onClick={() => onSocialLogin('google')}
        >
          <img
            alt=""
            className="absolute top-3 left-3 size-[19px]"
            src={googleIcon}
          />
        </button>
        <button
          aria-label="카카오로 계속하기"
          className="absolute top-[600px] left-[calc(50%+29px)] size-[43px] rounded-full border-0 bg-[#E5E8EB] p-0"
          type="button"
          onClick={() => onSocialLogin('kakao')}
        >
          <img
            alt=""
            className="absolute top-3 left-[11px] size-[21px]"
            src={kakaoIcon}
          />
        </button>

        <button
          className="absolute top-[675px] right-[25px] left-[25px] h-16 rounded-[15px] border border-[#191F28] bg-transparent text-[20px] leading-normal"
          type="button"
          onClick={onSignup}
        >
          회원가입
        </button>
      </div>
    </main>
  );
}
