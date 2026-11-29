import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  clearPendingEmployerSocialLogin,
  getSocialAuthResult,
  hasPendingEmployerSocialLogin,
  markEmployerSocialSignup,
} from '../../api/employerSocialAuth';
import { getEmployerOnboardingStatus } from '../../api/employerOnboarding';
import { getApiErrorResponse } from '../../api/errors';
import { useAuth } from '../../hooks/useAuth';

const SOCIAL_AUTH_FAILED_MESSAGE =
  '소셜 로그인에 실패했어요. 다시 시도해 주세요.';

function getSocialAuthQueryErrorMessage(code: string) {
  switch (code) {
    case 'SOCIAL_ROLE_MISMATCH':
      return '이 계정은 다른 회원 유형으로 가입되어 있어요. 사업주로 가입한 계정을 선택하거나 다른 계정으로 다시 시도해 주세요.';
    case 'WITHDRAWN_ACCOUNT':
      return '탈퇴한 계정이에요. 다른 계정으로 로그인해 주세요.';
    case 'SOCIAL_AUTH_FAILED':
    default:
      return SOCIAL_AUTH_FAILED_MESSAGE;
  }
}

function EmployerSocialAuthCallbackPage() {
  const navigate = useNavigate();
  const { applySession, isAuthInitializing } = useAuth();
  useEffect(() => {
    if (isAuthInitializing) return;
    let active = true;
    const handleResult = async () => {
      try {
        await Promise.resolve();
        if (!active) return;
        const queryError = new URLSearchParams(window.location.search).get(
          'error',
        );
        if (queryError !== null)
          throw new Error(getSocialAuthQueryErrorMessage(queryError));
        if (!hasPendingEmployerSocialLogin())
          throw new Error('소셜 로그인 진행 정보를 확인할 수 없어요.');
        const result = await getSocialAuthResult();
        if (!active) return;
        if (result.role !== 'EMPLOYER')
          throw new Error('사업주 계정으로 로그인해 주세요.');
        if (result.status === 'SIGNUP_REQUIRED') {
          markEmployerSocialSignup();
          clearPendingEmployerSocialLogin();
          navigate('/employer/signup/social', { replace: true });
          return;
        }
        if (
          result.status !== 'LOGIN' ||
          result.login?.role !== 'EMPLOYER' ||
          !result.login.accessToken
        )
          throw new Error('사업주 로그인 결과를 확인할 수 없어요.');
        applySession(result.login);
        const status = await getEmployerOnboardingStatus();
        if (!active) return;
        clearPendingEmployerSocialLogin();
        navigate(
          status.status === 'COMPLETED'
            ? '/employer/dashboard'
            : '/employer/onboarding',
          { replace: true },
        );
      } catch (error: unknown) {
        if (!active) return;
        clearPendingEmployerSocialLogin();
        window.alert(
          getApiErrorResponse(error)?.message ??
            (error instanceof Error
              ? error.message
              : SOCIAL_AUTH_FAILED_MESSAGE),
        );
        navigate('/employer/entry', { replace: true });
      }
    };
    void handleResult();
    return () => {
      active = false;
    };
  }, [applySession, isAuthInitializing, navigate]);
  return <div aria-busy="true" />;
}

export default EmployerSocialAuthCallbackPage;
