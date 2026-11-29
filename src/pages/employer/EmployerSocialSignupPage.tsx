import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AgreementCheckbox from '../../components/common/AgreementCheckbox';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmployerAuthLayout from '../../components/employer/EmployerAuthLayout';
import { EmployerTermContent } from './EmployerTermsPage';
import {
  confirmSocialPhoneVerification,
  getStudentSocialSignupTerms as getSocialSignupTerms,
  requestSocialPhoneVerification,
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

const input =
  'h-[58px] w-full rounded-[10px] border border-[rgba(112,115,124,0.22)] bg-white px-4 text-base text-[#171719] outline-none focus:border-[#00b894]';
const button =
  'h-[52px] rounded-xl bg-[#00b894] px-5 text-base font-semibold text-white disabled:bg-[#e1e2e4] disabled:text-[#8b95a1]';

function EmployerSocialSignupPage() {
  const navigate = useNavigate();
  const { applySession, isAuthInitializing } = useAuth();
  const [isSocialSignup] = useState(hasEmployerSocialSignup);
  const [terms, setTerms] = useState<SocialSignupTerm[] | null>(null);
  const [termsSaved, setTermsSaved] = useState(false);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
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

  if (!isSocialSignup) return <Navigate to="/employer/entry" replace />;

  const saveTerms = async () => {
    if (!terms?.length || pending) return;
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
      setTermsSaved(true);
    } catch (cause: unknown) {
      setError(
        getApiErrorResponse(cause)?.message ?? '약관 동의를 저장하지 못했어요.',
      );
    } finally {
      setPending(false);
    }
  };

  const sendCode = async () => {
    if (pending || !/^010\d{8}$/.test(phone)) return;
    setPending(true);
    setError(null);
    setExpiresAt(null);
    try {
      const response = await requestSocialPhoneVerification({
        phoneNumber: phone,
      });
      setExpiresAt(Date.now() + response.expiresIn * 1000);
      setCode('');
      setMessage(response.message);
    } catch (cause: unknown) {
      setError(
        getApiErrorResponse(cause)?.message ?? '인증번호를 보내지 못했어요.',
      );
    } finally {
      setPending(false);
    }
  };

  const verifyCode = async () => {
    if (pending || !expiresAt || code.length !== 6) return;
    if (Date.now() >= expiresAt) {
      setError('인증번호가 만료됐어요. 다시 요청해 주세요.');
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await confirmSocialPhoneVerification({
        phoneNumber: phone,
        code,
      });
      if (response.role !== 'EMPLOYER')
        throw new Error('사업주 계정으로 가입해 주세요.');
      applySession(response);
      clearEmployerSocialSignup();
      navigate('/employer/onboarding', {
        replace: true,
        state: { verifiedPhoneNumber: phone },
      });
    } catch (cause: unknown) {
      setError(
        getApiErrorResponse(cause)?.message ??
          (cause instanceof Error
            ? cause.message
            : '휴대전화 인증을 완료하지 못했어요.'),
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <EmployerAuthLayout
      title={termsSaved ? '휴대전화 인증' : '약관 동의'}
      description="HIRELINK 사업주 회원가입을 진행해주세요"
    >
      {!termsSaved ? (
        <div className="space-y-4">
          {terms && (
            <label className="flex items-center gap-3 border-b border-[#e6e8e9] pb-4">
              <AgreementCheckbox
                checked={
                  terms.length > 0 && terms.every((term) => term.isAgreed)
                }
                onChange={(checked) =>
                  setTerms(
                    terms.map((term) => ({ ...term, isAgreed: checked })),
                  )
                }
              />
              전체 동의
            </label>
          )}
          {terms?.map((term) => (
            <div key={term.termTypeId} className="flex items-center gap-3">
              <label className="flex flex-1 items-center gap-3">
                <AgreementCheckbox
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
            className={`${button} w-full`}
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
      ) : (
        <div className="space-y-6">
          <label className="block">
            <span className="mb-1.5 block font-semibold">전화번호</span>
            <div className="flex gap-2">
              <input
                type="tel"
                aria-label="전화번호"
                className={`${input} min-w-0 flex-1`}
                value={phone}
                maxLength={11}
                onChange={(event) => {
                  setPhone(event.target.value.replace(/\D/g, ''));
                  setExpiresAt(null);
                  setCode('');
                  setMessage(null);
                }}
              />
              <button
                type="button"
                className={button}
                disabled={pending || !/^010\d{8}$/.test(phone)}
                onClick={() => void sendCode()}
              >
                {expiresAt ? '재전송' : '인증'}
              </button>
            </div>
          </label>
          {expiresAt && (
            <label className="block">
              <span className="mb-1.5 block font-semibold">인증번호 입력</span>
              <input
                className={input}
                inputMode="numeric"
                aria-label="인증번호"
                value={code}
                maxLength={6}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, ''))
                }
              />
            </label>
          )}
          {message && <p className="text-sm text-[#007a63]">{message}</p>}
          <button
            type="button"
            className={`${button} w-full`}
            disabled={
              pending || !expiresAt || code.length !== 6 || isAuthInitializing
            }
            onClick={() => void verifyCode()}
          >
            {pending ? '확인 중' : '확인'}
          </button>
        </div>
      )}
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
          navigate('/employer/demo/onboarding');
        }}
      >
        처음으로
      </button>
      {termDetail && (
        <ConfirmModal
          title="약관 상세"
          confirmLabel="확인"
          onCancel={() => setTermDetail(null)}
          onConfirm={() => setTermDetail(null)}
        >
          <div className="mt-4 max-h-[60vh] overflow-y-auto">
            <EmployerTermContent termId={termDetail} />
          </div>
        </ConfirmModal>
      )}
    </EmployerAuthLayout>
  );
}

export default EmployerSocialSignupPage;
