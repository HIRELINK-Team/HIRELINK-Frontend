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
        const error = new URLSearchParams(window.location.search).get('error');
        if (error) throw new Error(error);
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
              : '소셜 로그인에 실패했어요.'),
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
