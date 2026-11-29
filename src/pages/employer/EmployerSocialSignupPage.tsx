import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import AgreementCheckbox from '../../components/common/AgreementCheckbox';
import EmployerAuthLayout from '../../components/employer/EmployerAuthLayout';
import EmployerTermDetailModal from '../../components/employer/EmployerTermDetailModal';
import EmployerOnboardingPage from './EmployerOnboardingPage';
import {
  getStudentSocialSignupTerms as getSocialSignupTerms,
  saveStudentSocialSignupTerms as saveSocialSignupTerms,
} from '../../api/socialAuth';
import {
  clearEmployerSocialSignup,
  hasEmployerSocialSignup,
} from '../../api/employerSocialAuth';
import { getApiErrorResponse } from '../../api/errors';
import { useAuth } from '../../hooks/useAuth';
import { getEmployerTermContentId as getTermContentId } from '../../utils/employerSocialTerms';
import type { SocialSignupTerm } from '../../types/socialTerms';
import type { EmployerOnboardingNavigationState } from '../../types/employerOnboarding';

const button =
  'h-[52px] rounded-xl bg-[#00b894] px-5 text-base font-semibold text-white disabled:bg-[#e1e2e4] disabled:text-[#8b95a1]';

function EmployerSocialSignupPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const routeState = location.state as EmployerOnboardingNavigationState | null;
  const { isAuthInitializing, isAuthenticated } = useAuth();
  const [isSocialSignup] = useState(hasEmployerSocialSignup);
  const [terms, setTerms] = useState<SocialSignupTerm[] | null>(
    () => routeState?.termsSnapshot ?? null,
  );
  const termsSaved = routeState?.signupStep === 'manager';
  const isReadOnly = !isSocialSignup;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [termDetail, setTermDetail] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    if (!isSocialSignup) return;
    let active = true;
    void getSocialSignupTerms()
      .then(({ terms: next }) => {
        if (active) {
          setTerms(next);
          setError(null);
        }
      })
      .catch((cause: unknown) => {
        if (active)
          setError(
            getApiErrorResponse(cause)?.message ??
              '약관을 불러오지 못했어요. 다시 시도해 주세요.',
          );
      });
    return () => {
      active = false;
    };
  }, [isSocialSignup, loadAttempt]);

  if (isReadOnly && isAuthInitializing) return <div aria-busy="true" />;
  if (isReadOnly && (!isAuthenticated || !routeState?.termsSnapshot))
    return <Navigate to="/employer/entry" replace />;
  if (termsSaved)
    return (
      <EmployerOnboardingPage
        socialSignup={!isReadOnly}
        onBack={() => navigate(-1)}
      />
    );

  const saveTerms = async () => {
    if (!terms?.length || pending) return;
    if (isReadOnly) {
      navigate('/employer/onboarding', {
        state: { canGoBackToTerms: true },
      });
      return;
    }
    if (
      terms.some(
        (term) => !term.currentVersion || !getTermContentId(term.termTypeName),
      )
    ) {
      setError('약관 본문 또는 버전을 확인할 수 없어 가입을 진행할 수 없어요.');
      return;
    }
    setPending(true);
    setError(null);
    try {
      const saved = await saveSocialSignupTerms({
        agreements: terms.map((term) => ({
          termTypeId: term.termTypeId,
          version: term.currentVersion!,
          isAgreed: term.isAgreed,
        })),
      });
      setTerms(saved.terms);
      // 약관/담당자 화면을 방문 기록에 남겨 브라우저 뒤로가기도 한 단계씩 이동한다.
      navigate(location.pathname, {
        replace: true,
        state: { termsSnapshot: saved.terms },
      });
      navigate(location.pathname, {
        state: { termsSnapshot: saved.terms, signupStep: 'manager' },
      });
    } catch (cause: unknown) {
      setError(
        getApiErrorResponse(cause)?.message ?? '약관 동의를 저장하지 못했어요.',
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <EmployerAuthLayout
      title="약관 동의"
      description="서비스 이용을 위해 아래 약관을 확인하고 동의해주세요"
      termsStep
    >
      <div>
        {terms && (
          <label className="flex h-12 items-center gap-2 rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-4 text-base font-medium">
            <AgreementCheckbox
              disabled={isReadOnly}
              checked={terms.length > 0 && terms.every((term) => term.isAgreed)}
              onChange={(checked) =>
                setTerms(terms.map((term) => ({ ...term, isAgreed: checked })))
              }
            />
            모든 약관에 동의합니다
          </label>
        )}
        <div className="mt-1 space-y-3 rounded-xl border border-[#e6e8e9] bg-white px-4 pt-5 pb-4">
          {terms?.map((term) => (
            <div
              key={term.termTypeId}
              className="flex items-center gap-2 text-sm text-[#707577]"
            >
              <label className="flex flex-1 items-center gap-3">
                <AgreementCheckbox
                  disabled={isReadOnly}
                  checked={term.isAgreed}
                  onChange={(checked) =>
                    setTerms(
                      terms.map((item) =>
                        item.termTypeId === term.termTypeId
                          ? { ...item, isAgreed: checked }
                          : item,
                      ),
                    )
                  }
                />
                {term.isRequired ? '[필수]' : '[선택]'} {term.termTypeName}
              </label>
              <button
                type="button"
                aria-label={`${term.termTypeName} 상세 보기`}
                onClick={() => {
                  const id = getTermContentId(term.termTypeName);
                  if (id) setTermDetail(id);
                  else setError('등록된 약관 본문이 없어요.');
                }}
                className="px-2 text-xl text-[#aeb4bc]"
              >
                ›
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setTermDetail('privacy')}
            className="flex w-full items-center justify-between border-t border-[#f3f4f4] pt-3 text-left text-xs text-[#707577]"
          >
            개인정보 처리방침 <span aria-hidden="true">›</span>
          </button>
        </div>
        {!terms && error && (
          <button
            type="button"
            onClick={() => setLoadAttempt((value) => value + 1)}
          >
            다시 시도
          </button>
        )}
        <button
          type="button"
          className={`${button} mt-6 ml-auto block w-40`}
          disabled={
            !terms?.length ||
            terms.some((term) => term.isRequired && !term.isAgreed) ||
            pending ||
            isAuthInitializing
          }
          onClick={() => void saveTerms()}
        >
          {pending ? '저장 중' : '다음'}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-4 text-sm text-[#e11e1e]">
          {error}
        </p>
      )}
      <button
        type="button"
        className="mt-6 text-sm text-[#70737c]"
        disabled={pending}
        onClick={() => {
          clearEmployerSocialSignup();
          navigate('/employer/entry', { replace: true });
        }}
      >
        이전
      </button>
      {termDetail && (
        <EmployerTermDetailModal
          termId={termDetail}
          onClose={() => setTermDetail(null)}
        />
      )}
    </EmployerAuthLayout>
  );
}

export default EmployerSocialSignupPage;
