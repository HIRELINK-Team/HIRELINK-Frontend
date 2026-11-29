import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import SelectField from '../../components/common/SelectField';
import AgreementCheckbox from '../../components/common/AgreementCheckbox';
import EmployerAddressSearchModal from '../../components/employer/EmployerAddressSearchModal';
import hirelinkLogo from '../../assets/hirelink-logo.svg';
import { requestPhoneVerification, verifyPhone } from '../../api/auth';
import {
  getAuthSessionVersion,
  subscribeToAuthInvalidation,
} from '../../api/accessToken';
import { getApiErrorResponse, getApiErrorStatus } from '../../api/errors';
import {
  getMyTermAgreements,
  updateMyTermAgreements,
} from '../../api/student/termAgreements';
import {
  completeEmployerOnboarding,
  extractOnboardingBusinessRegistration,
  getEmployerOnboardingStatus,
  restartEmployerOnboarding,
  verifyOnboardingBusinessRegistration,
} from '../../api/employerOnboarding';
import {
  BETA_DEFAULT_WORKPLACE_COORDINATES,
  EMPLOYEE_COUNT_OPTIONS,
  EMPLOYEE_COUNT_RANGE_BY_CODE,
  MAX_REGISTRATION_FILE_SIZE,
  REFERRAL_SOURCE_OPTIONS,
} from '../../data/employerOnboardingData';
import {
  EMPLOYER_ADDRESS_MOCKS,
  EMPLOYER_INDUSTRY_OPTIONS,
} from '../../data/employerProfileData';
import { useEmployerProfile } from '../../hooks/useEmployerProfile';
import { getEmployerTermContentId } from '../../utils/employerSocialTerms';
import type { SelectOption } from '../../components/common/SelectField';
import { EmployerTermContent } from './EmployerTermsPage';
import type {
  EmployerOnboardingForm,
  EmployerOnboardingAttemptResponse,
  EmployerOnboardingRequest,
  EmployeeCountCode,
  OnboardingStep,
  ReferralSourceCode,
} from '../../types/employerOnboarding';
import type { EmployerIndustryCode } from '../../types/employerProfile';
import type { TermOverview } from '../../types/termAgreement';

type OpenSelect = 'referral' | 'industry' | 'employeeCount' | null;

const INITIAL_FORM: EmployerOnboardingForm = {
  manager: {
    name: '',
    phoneParts: ['', '', ''],
    verificationCode: '',
    referralSource: '',
  },
  business: {
    name: '',
    registrationNumberParts: ['', '', ''],
    registrationFile: null,
    industry: '',
    employeeCount: '',
    address: '',
    detailAddress: '',
  },
  agreements: {
    terms: false,
    privacy: false,
    marketing: false,
  },
};

const inputClassName =
  'h-[58px] w-full rounded-[10px] border border-[rgba(112,115,124,0.22)] bg-white px-4 text-base text-[#171719] outline-none transition-colors placeholder:text-[#8b95a1] hover:border-[#aeb4bc] focus:border-[#00b894] focus:ring-2 focus:ring-[#00b894]/10';

const ALLOWED_REGISTRATION_FILE_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);
const ALLOWED_REGISTRATION_FILE_EXTENSION = /\.(pdf|jpe?g|png)$/i;

const TERM_AGREEMENTS = [
  {
    field: 'terms',
    contentId: 'service',
    label: '이용약관에 동의합니다 (선택)',
  },
  {
    field: 'privacy',
    contentId: 'collection',
    label: '개인정보 수집·이용에 동의합니다 (선택)',
  },
  {
    field: 'marketing',
    contentId: 'marketing',
    label: '광고성 정보 수신에 동의합니다 (선택)',
  },
] as const;

function formatRemainingTime(seconds: number) {
  const minute = Math.floor(seconds / 60);
  const second = String(seconds % 60).padStart(2, '0');
  return `${minute}:${second}`;
}

function getPhoneRequestErrorMessage(error: unknown) {
  const status = getApiErrorStatus(error);
  const apiError = getApiErrorResponse(error);

  if (status === 400) return apiError?.message ?? '전화번호를 확인해 주세요.';
  if (status === 401) return '로그인 정보를 확인하지 못했습니다.';
  if (status === 403) return '휴대전화 인증을 요청할 수 없는 계정이에요.';
  if (status === 429)
    return (
      apiError?.message ?? '요청 횟수가 초과됐어요. 잠시 후 다시 시도해 주세요.'
    );
  if (status && status >= 500)
    return '인증번호를 전송하지 못했어요. 잠시 후 다시 시도해 주세요.';
  return apiError?.message ?? '인증번호 요청을 완료하지 못했어요.';
}

function getPhoneVerificationErrorMessage(error: unknown) {
  const status = getApiErrorStatus(error);
  const apiError = getApiErrorResponse(error);

  if (status === 400)
    return apiError?.message ?? '인증번호가 일치하지 않거나 만료됐어요.';
  if (status === 401) return '로그인 정보를 확인하지 못했습니다.';
  if (status === 409)
    return apiError?.message ?? '이미 다른 계정에서 사용 중인 전화번호예요.';
  if (status === 429)
    return apiError?.message ?? '인증번호 입력 횟수가 초과됐어요.';
  if (status && status >= 500)
    return '인증번호를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.';
  return apiError?.message ?? '인증번호 확인을 완료하지 못했어요.';
}

function getTermAgreementErrorMessage(error: unknown) {
  const status = getApiErrorStatus(error);
  const apiError = getApiErrorResponse(error);

  if (status === 400) return apiError?.message ?? '약관 동의를 확인해 주세요.';
  if (status === 401) return '로그인 정보를 확인하지 못했습니다.';
  if (status === 403) return '약관 동의를 저장할 권한이 없습니다.';
  if (status === 404) return '약관 정보를 찾지 못했습니다.';
  if (status && status >= 500)
    return '약관 동의를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
  return apiError?.message ?? '약관 동의를 저장하지 못했어요.';
}

function getOcrErrorMessage(error: unknown) {
  const status = getApiErrorStatus(error);
  const apiError = getApiErrorResponse(error);
  if (apiError?.message) return apiError.message;
  if (!status && error instanceof Error) return error.message;

  if (status === 400) return apiError?.message ?? '파일을 다시 확인해 주세요.';
  if (status === 401) return '로그인 정보를 확인하지 못했습니다.';
  if (status === 403) return '사업주 계정만 사업자등록증을 확인할 수 있어요.';
  if (status === 413) return '5MB 이하의 파일을 선택해 주세요.';
  if (status === 415) return 'PDF, JPG, PNG 파일만 선택할 수 있어요.';
  if (status === 422)
    return apiError?.message ?? '사업자등록번호를 인식하지 못했어요.';
  if (status === 502)
    return 'OCR 서비스에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.';
  if (status && status >= 500)
    return '서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';

  return apiError?.message ?? '사업자등록증을 확인하지 못했어요.';
}

function getVerificationErrorMessage(error: unknown) {
  const status = getApiErrorStatus(error);
  const apiError = getApiErrorResponse(error);
  if (apiError?.message) return apiError.message;
  if (!status && error instanceof Error) return error.message;

  if (status === 400)
    return apiError?.message ?? '사업자등록번호를 다시 확인해 주세요.';
  if (status === 401) return '로그인 정보를 확인하지 못했습니다.';
  if (status === 403) return '사업주 계정만 사업자번호를 조회할 수 있어요.';
  if (status === 502)
    return '국세청 조회 서비스에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.';
  if (status && status >= 500)
    return '서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';

  return apiError?.message ?? '사업자등록번호를 조회하지 못했어요.';
}

function getWorkplaceCreationErrorMessage(error: unknown) {
  const status = getApiErrorStatus(error);
  const apiError = getApiErrorResponse(error);
  if (apiError?.message) return apiError.message;
  if (!status && error instanceof Error) return error.message;

  if (status === 400)
    return apiError?.message ?? '사업장 정보를 다시 확인해 주세요.';
  if (status === 401) return '로그인 정보를 확인하지 못했습니다.';
  if (status === 403) return '사업주 계정만 사업장을 등록할 수 있어요.';
  if (status === 404) return '선택한 업종 정보를 찾지 못했어요.';
  if (status === 409) return '이미 등록된 사업자등록번호예요.';
  if (status === 415) return '사업장 등록 요청 형식이 올바르지 않아요.';
  if (status === 502)
    return '국세청 조회 서비스에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.';
  if (status && status >= 500)
    return '서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';

  return apiError?.message ?? '사업장을 등록하지 못했어요.';
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1.5 block text-base leading-6 font-semibold tracking-[-0.16px] text-[#171719]">
      {children}
    </span>
  );
}

function StepProgress({ step }: { step: OnboardingStep }) {
  return (
    <div className="mt-4">
      <p className="text-sm font-medium text-[#70737c]">
        {step}/2 {step === 1 ? '담당자 정보' : '사업장 정보'}
      </p>
      <div className="mt-2 flex gap-2.5">
        <span className="h-[7px] flex-1 rounded-[3px] bg-[#00b894]" />
        <span
          className={`h-[7px] flex-1 rounded-[3px] ${step === 2 ? 'bg-[#00b894]' : 'bg-[#e1e2e4]'}`}
        />
      </div>
    </div>
  );
}

function SplitNumberInput({
  parts,
  lengths,
  label,
  onChange,
}: {
  parts: [string, string, string];
  lengths: [number, number, number];
  label: string;
  onChange: (index: number, value: string) => void;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      {parts.map((part, index) => (
        <div key={index} className="contents">
          {index > 0 && (
            <span className="shrink-0 text-[13px] text-[#70737c]">-</span>
          )}
          <input
            type="text"
            inputMode="numeric"
            value={part}
            maxLength={lengths[index]}
            aria-label={`${label} ${index + 1}번째 자리`}
            onChange={(event) => onChange(index, event.target.value)}
            className={`${inputClassName} min-w-0 flex-1`}
          />
        </div>
      ))}
    </div>
  );
}

function FormSelect<T extends string>({
  label,
  value,
  options,
  placeholder,
  name,
  openSelect,
  onOpenSelect,
  onChange,
}: {
  label: string;
  value: T | '';
  options: SelectOption<T>[];
  placeholder: string;
  name: Exclude<OpenSelect, null>;
  openSelect: OpenSelect;
  onOpenSelect: (name: OpenSelect) => void;
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <SelectField
        value={value as T}
        options={options}
        placeholder={placeholder}
        ariaLabel={label}
        isOpen={openSelect === name}
        onOpenChange={(isOpen) => onOpenSelect(isOpen ? name : null)}
        onChange={onChange}
      />
    </div>
  );
}

function EmployerOnboardingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const verifiedPhoneNumber =
    (location.state as { verifiedPhoneNumber?: string } | null)
      ?.verifiedPhoneNumber ?? '';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { loadProfile } = useEmployerProfile();
  const [step, setStep] = useState<OnboardingStep>(1);
  const attemptRef = useRef<EmployerOnboardingAttemptResponse | null>(null);
  const attemptRequestRef =
    useRef<Promise<EmployerOnboardingAttemptResponse> | null>(null);
  const initializationRef = useRef<Promise<void> | null>(null);
  const sessionVersionRef = useRef(getAuthSessionVersion());
  const ocrRevisionRef = useRef(0);
  const registrationRevisionRef = useRef(0);
  const verifiedRegistrationRef = useRef<string | null>(null);
  const formalTermsRef = useRef<TermOverview[] | null>(null);
  const [attempt, setAttempt] =
    useState<EmployerOnboardingAttemptResponse | null>(null);
  const [isStartingAttempt, setIsStartingAttempt] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [termDetail, setTermDetail] = useState<string | null>(null);
  const [form, setForm] = useState<EmployerOnboardingForm>(() => ({
    ...INITIAL_FORM,
    manager: {
      ...INITIAL_FORM.manager,
      phoneParts: verifiedPhoneNumber
        ? [
            verifiedPhoneNumber.slice(0, 3),
            verifiedPhoneNumber.slice(3, 7),
            verifiedPhoneNumber.slice(7, 11),
          ]
        : ['', '', ''],
    },
  }));
  const [openSelect, setOpenSelect] = useState<OpenSelect>(null);
  const [isVerificationRequested, setIsVerificationRequested] = useState(false);
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [isPhoneRequesting, setIsPhoneRequesting] = useState(false);
  const [isPhoneVerifying, setIsPhoneVerifying] = useState(false);
  const [verificationExpiresAt, setVerificationExpiresAt] = useState<
    number | null
  >(null);
  const [verificationRemainingSeconds, setVerificationRemainingSeconds] =
    useState(0);
  const [phoneVerificationMessage, setPhoneVerificationMessage] = useState<
    string | null
  >(null);
  const [phoneVerificationError, setPhoneVerificationError] = useState<
    string | null
  >(null);
  const [isRegistrationChecked, setIsRegistrationChecked] = useState(false);
  const [isOcrComplete, setIsOcrComplete] = useState(false);
  const [isOcrLoading, setIsOcrLoading] = useState(false);
  const [isRegistrationChecking, setIsRegistrationChecking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [ocrMessage, setOcrMessage] = useState<string | null>(null);
  const [registrationMessage, setRegistrationMessage] = useState<string | null>(
    null,
  );
  const [registrationError, setRegistrationError] = useState<string | null>(
    null,
  );
  const [submitError, setSubmitError] = useState<string | null>(null);

  const requireAttempt = useCallback(() => {
    const current = attemptRef.current;
    if (!current || getAuthSessionVersion() !== sessionVersionRef.current)
      throw new Error('휴대전화 인증 후 온보딩을 다시 시작해 주세요.');
    if (Date.now() >= Date.parse(current.expiresAt))
      throw new Error(
        '온보딩 시도가 만료됐어요. 페이지에 다시 진입해 등록증을 재인증해 주세요.',
      );
    return current.attemptId;
  }, []);

  const beginAttempt = useCallback(() => {
    if (attemptRef.current) {
      try {
        requireAttempt();
        return Promise.resolve(attemptRef.current);
      } catch (error: unknown) {
        return Promise.reject(error);
      }
    }
    if (attemptRequestRef.current) return attemptRequestRef.current;
    setIsStartingAttempt(true);
    const request = restartEmployerOnboarding()
      .then((next) => {
        if (getAuthSessionVersion() !== sessionVersionRef.current)
          throw new Error(
            '로그인 정보가 변경됐어요. 온보딩에 다시 진입해 주세요.',
          );
        attemptRef.current = next;
        setAttempt(next);
        return next;
      })
      .finally(() => {
        attemptRequestRef.current = null;
        setIsStartingAttempt(false);
      });
    attemptRequestRef.current = request;
    return request;
  }, [requireAttempt]);

  useEffect(() => {
    if (!verificationExpiresAt || isPhoneVerified) return;

    const intervalId = window.setInterval(() => {
      setVerificationRemainingSeconds(
        Math.max(0, Math.ceil((verificationExpiresAt - Date.now()) / 1000)),
      );
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isPhoneVerified, verificationExpiresAt]);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(async () => {
        if (!active) return;
        initializationRef.current ??= (async () => {
          const status = await getEmployerOnboardingStatus();
          if (status.status === 'COMPLETED') {
            navigate('/employer/dashboard', { replace: true });
            return;
          }
          const { terms } = await getMyTermAgreements();
          formalTermsRef.current = terms;
          setForm((current) => ({
            ...current,
            agreements: {
              ...current.agreements,
              ...Object.fromEntries(
                terms.flatMap((term) => {
                  const field = TERM_AGREEMENTS.find(
                    (item) =>
                      item.contentId ===
                      getEmployerTermContentId(term.termTypeName),
                  )?.field;
                  return field ? [[field, term.isAgreed]] : [];
                }),
              ),
            },
          }));
          await beginAttempt();
          setIsPhoneVerified(true);
          setPhoneVerificationMessage(
            '기존 계정의 휴대전화 인증이 완료되었어요.',
          );
        })();
        await initializationRef.current;
      })
      .catch((error: unknown) => {
        if (active) setSubmitError(getWorkplaceCreationErrorMessage(error));
      });
    const unsubscribe = subscribeToAuthInvalidation(() => {
      attemptRef.current = null;
      setAttempt(null);
      ocrRevisionRef.current += 1;
      registrationRevisionRef.current += 1;
      verifiedRegistrationRef.current = null;
      setIsOcrComplete(false);
      setIsRegistrationChecked(false);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [beginAttempt, navigate]);

  const isPhoneComplete = form.manager.phoneParts.every(
    (part, index) => part.length === (index === 0 ? 3 : 4),
  );
  const isRegistrationNumberComplete =
    form.business.registrationNumberParts.every(
      (part, index) => part.length === [3, 2, 5][index],
    );
  const isStepOneComplete = Boolean(
    form.manager.name.trim() && isPhoneVerified && form.manager.referralSource,
  );
  const isVerificationExpired =
    isVerificationRequested &&
    verificationRemainingSeconds <= 0 &&
    !isPhoneVerified;
  const isStepTwoComplete = Boolean(
    isStepOneComplete &&
    attempt &&
    form.business.name.trim() &&
    isRegistrationNumberComplete &&
    isRegistrationChecked &&
    form.business.registrationFile &&
    isOcrComplete &&
    form.business.industry &&
    form.business.employeeCount &&
    form.business.address.trim(),
  );

  const updateManager = <K extends keyof EmployerOnboardingForm['manager']>(
    field: K,
    value: EmployerOnboardingForm['manager'][K],
  ) => {
    setForm((current) => ({
      ...current,
      manager: { ...current.manager, [field]: value },
    }));
  };

  const updateBusiness = <K extends keyof EmployerOnboardingForm['business']>(
    field: K,
    value: EmployerOnboardingForm['business'][K],
  ) => {
    setForm((current) => ({
      ...current,
      business: { ...current.business, [field]: value },
    }));
    setSubmitError(null);
  };

  const updateBusinessFields = (
    fields: Partial<EmployerOnboardingForm['business']>,
  ) => {
    setForm((current) => ({
      ...current,
      business: { ...current.business, ...fields },
    }));
  };

  const handlePhonePartChange = (index: number, value: string) => {
    if (isSubmitting || isStartingAttempt) return;
    attemptRef.current = null;
    setAttempt(null);
    ocrRevisionRef.current += 1;
    registrationRevisionRef.current += 1;
    verifiedRegistrationRef.current = null;
    setIsOcrComplete(false);
    setIsOcrLoading(false);
    setIsRegistrationChecked(false);
    const nextParts = [...form.manager.phoneParts] as [string, string, string];
    const maxLength = index === 0 ? 3 : 4;
    nextParts[index] = value.replace(/\D/g, '').slice(0, maxLength);
    updateManager('phoneParts', nextParts);
    setIsVerificationRequested(false);
    setIsPhoneVerified(false);
    setVerificationExpiresAt(null);
    setVerificationRemainingSeconds(0);
    setPhoneVerificationMessage(null);
    setPhoneVerificationError(null);
    updateManager('verificationCode', '');
  };

  const handleVerificationCodeChange = (value: string) => {
    const nextCode = value.replace(/\D/g, '').slice(0, 6);
    updateManager('verificationCode', nextCode);
    setPhoneVerificationError(null);
  };

  const getPhoneNumber = () => form.manager.phoneParts.join('-');

  const handleRequestPhoneVerification = async () => {
    if (!isPhoneComplete || isPhoneRequesting || isPhoneVerified) return;

    setIsPhoneRequesting(true);
    setPhoneVerificationError(null);
    setPhoneVerificationMessage(null);
    setIsPhoneVerified(false);

    try {
      const response = await requestPhoneVerification({
        phoneNumber: getPhoneNumber(),
      });
      setIsVerificationRequested(true);
      updateManager('verificationCode', '');
      setVerificationRemainingSeconds(response.expiresIn);
      setVerificationExpiresAt(Date.now() + response.expiresIn * 1000);
      setPhoneVerificationMessage(response.message);
    } catch (error: unknown) {
      setPhoneVerificationError(getPhoneRequestErrorMessage(error));
    } finally {
      setIsPhoneRequesting(false);
    }
  };

  const handleVerifyPhone = async () => {
    if (
      !isVerificationRequested ||
      form.manager.verificationCode.length !== 6 ||
      isVerificationExpired ||
      isPhoneVerifying ||
      isPhoneVerified
    ) {
      return;
    }

    setIsPhoneVerifying(true);
    setPhoneVerificationError(null);

    try {
      const response = await verifyPhone({
        phoneNumber: getPhoneNumber(),
        code: form.manager.verificationCode,
      });
      setIsPhoneVerified(true);
      setVerificationExpiresAt(null);
      setVerificationRemainingSeconds(0);
      setPhoneVerificationMessage(response.message);
      try {
        await beginAttempt();
        setSubmitError(null);
      } catch (error: unknown) {
        setSubmitError(getWorkplaceCreationErrorMessage(error));
      }
    } catch (error: unknown) {
      setIsPhoneVerified(false);
      setPhoneVerificationError(getPhoneVerificationErrorMessage(error));
    } finally {
      setIsPhoneVerifying(false);
    }
  };

  const handleRegistrationNumberChange = (index: number, value: string) => {
    if (isSubmitting) return;
    registrationRevisionRef.current += 1;
    verifiedRegistrationRef.current = null;
    const nextParts = [...form.business.registrationNumberParts] as [
      string,
      string,
      string,
    ];
    const maxLength = [3, 2, 5][index];
    nextParts[index] = value.replace(/\D/g, '').slice(0, maxLength);
    updateBusinessFields({ registrationNumberParts: nextParts });
    setIsRegistrationChecked(false);
    setRegistrationMessage(null);
    setRegistrationError(null);
    setSubmitError(null);
  };

  const applyBusinessAutofill = ({
    registrationNumber,
    address,
  }: {
    registrationNumber?: string;
    address?: string;
  }) => {
    const fields: Partial<EmployerOnboardingForm['business']> = {};

    if (registrationNumber !== undefined) {
      const digits = registrationNumber.replace(/\D/g, '');
      fields.registrationNumberParts = [
        digits.slice(0, 3),
        digits.slice(3, 5),
        digits.slice(5, 10),
      ];
      setIsRegistrationChecked(false);
      setRegistrationMessage(null);
      setRegistrationError(null);
    }

    if (address !== undefined) {
      fields.address = address;
    }

    updateBusinessFields(fields);
    setSubmitError(null);
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0] ?? null;
    if (!file || isSubmitting) return;

    event.target.value = '';
    const revision = ++ocrRevisionRef.current;
    setIsOcrLoading(false);
    registrationRevisionRef.current += 1;
    verifiedRegistrationRef.current = null;
    setIsOcrComplete(false);
    setIsRegistrationChecked(false);
    setRegistrationMessage(null);
    setRegistrationError(null);
    updateBusiness('registrationFile', file);

    const isSupportedType =
      ALLOWED_REGISTRATION_FILE_TYPES.has(file.type) ||
      ALLOWED_REGISTRATION_FILE_EXTENSION.test(file.name);

    if (!isSupportedType) {
      setFileError('PDF, JPG, PNG 파일만 선택할 수 있어요.');
      setOcrMessage(null);
      return;
    }

    if (file.size > MAX_REGISTRATION_FILE_SIZE) {
      setFileError('5MB 이하의 파일을 선택해 주세요.');
      setOcrMessage(null);
      return;
    }

    setFileError(null);
    setOcrMessage(null);
    setIsOcrComplete(false);
    setIsRegistrationChecked(false);
    setRegistrationMessage(null);
    setRegistrationError(null);
    setSubmitError(null);
    updateBusiness('registrationFile', file);

    setIsOcrLoading(true);
    try {
      const attemptId = requireAttempt();
      const response = await extractOnboardingBusinessRegistration(
        attemptId,
        file,
      );
      if (
        revision !== ocrRevisionRef.current ||
        attemptId !== attemptRef.current?.attemptId
      )
        return;
      applyBusinessAutofill({
        registrationNumber: response.businessRegistrationNumber,
      });
      setIsOcrComplete(true);
      setOcrMessage('사업자등록번호를 불러왔어요. 주소를 직접 확인해 주세요.');
    } catch (error: unknown) {
      if (revision === ocrRevisionRef.current)
        setFileError(getOcrErrorMessage(error));
    } finally {
      if (revision === ocrRevisionRef.current) setIsOcrLoading(false);
    }
  };

  const handleRegistrationCheck = async () => {
    if (
      !isRegistrationNumberComplete ||
      !isOcrComplete ||
      isOcrLoading ||
      isRegistrationChecking ||
      isSubmitting
    )
      return;
    const revision = registrationRevisionRef.current;
    const registrationNumber = form.business.registrationNumberParts.join('-');

    setIsRegistrationChecking(true);
    setIsRegistrationChecked(false);
    setRegistrationMessage(null);
    setRegistrationError(null);
    setSubmitError(null);

    try {
      const attemptId = requireAttempt();
      const response = await verifyOnboardingBusinessRegistration(attemptId, {
        businessRegistrationNumber: registrationNumber,
      });
      if (
        revision !== registrationRevisionRef.current ||
        attemptId !== attemptRef.current?.attemptId
      )
        return;

      if (
        response.valid &&
        response.businessRegistrationNumber.replace(/\D/g, '') ===
          registrationNumber.replace(/\D/g, '')
      ) {
        verifiedRegistrationRef.current = registrationNumber;
        setIsRegistrationChecked(true);
        setRegistrationMessage(response.message);
      } else {
        setRegistrationError(
          response.message || '유효하지 않은 사업자등록번호예요.',
        );
      }
    } catch (error: unknown) {
      if (revision === registrationRevisionRef.current)
        setRegistrationError(getVerificationErrorMessage(error));
    } finally {
      setIsRegistrationChecking(false);
    }
  };

  const handleAgreementChange = (
    field: keyof EmployerOnboardingForm['agreements'],
    checked: boolean,
  ) => {
    setForm((current) => ({
      ...current,
      agreements: { ...current.agreements, [field]: checked },
    }));
  };

  const handleNextStep = async () => {
    if (!isStepOneComplete || isStartingAttempt) return;
    setSubmitError(null);
    try {
      await beginAttempt();
      setOpenSelect(null);
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error: unknown) {
      setSubmitError(getWorkplaceCreationErrorMessage(error));
    }
  };

  const handleComplete = async () => {
    if (
      !isStepTwoComplete ||
      isOcrLoading ||
      isRegistrationChecking ||
      isSubmitting
    )
      return;
    const selectedBusinessType = EMPLOYER_INDUSTRY_OPTIONS.find(
      (option) => option.value === form.business.industry,
    );
    if (
      !selectedBusinessType ||
      !form.business.employeeCount ||
      !form.manager.referralSource
    )
      return;
    const registrationNumber = form.business.registrationNumberParts.join('-');
    if (verifiedRegistrationRef.current !== registrationNumber) {
      setSubmitError('현재 사업자등록번호를 다시 확인해 주세요.');
      return;
    }
    const request: EmployerOnboardingRequest = {
      profile: {
        name: form.manager.name.trim(),
        acquisitionChannel: form.manager.referralSource,
      },
      workplace: {
        workplaceName: form.business.name.trim(),
        businessRegistrationNumber: registrationNumber,
        businessTypeId: selectedBusinessType.id,
        employeeCountRange:
          EMPLOYEE_COUNT_RANGE_BY_CODE[form.business.employeeCount],
        workplaceAddress: form.business.address.trim(),
        workplaceAddressDetail: form.business.detailAddress.trim(),
        ...BETA_DEFAULT_WORKPLACE_COORDINATES,
      },
    };
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const attemptId = requireAttempt();
      // 소셜 가입에서 이미 저장한 필수 동의는 보존하고, 화면에서 바꾼 동의만 갱신한다.
      const terms =
        formalTermsRef.current ?? (await getMyTermAgreements()).terms;
      formalTermsRef.current = terms;
      if (
        terms.some((term) => {
          const field = TERM_AGREEMENTS.find(
            (item) =>
              item.contentId === getEmployerTermContentId(term.termTypeName),
          )?.field;
          return (
            term.isRequired && !(field ? form.agreements[field] : term.isAgreed)
          );
        })
      )
        throw new Error('필수 약관에 동의한 후 다시 시도해 주세요.');
      const agreements = terms.flatMap((term) => {
        const field = TERM_AGREEMENTS.find(
          (item) =>
            item.contentId === getEmployerTermContentId(term.termTypeName),
        )?.field;
        if (!field || term.isAgreed === form.agreements[field]) return [];
        if (!term.currentVersion)
          throw new Error(
            '약관 버전을 확인할 수 없어요. 다시 로그인해 주세요.',
          );
        return [
          {
            termTypeId: term.termTypeId,
            version: term.currentVersion,
            isAgreed: form.agreements[field],
          },
        ];
      });
      if (agreements.length) {
        try {
          await updateMyTermAgreements({ agreements });
        } catch (error: unknown) {
          setSubmitError(getTermAgreementErrorMessage(error));
          return;
        }
        formalTermsRef.current = terms.map((term) => {
          const saved = agreements.find(
            (item) => item.termTypeId === term.termTypeId,
          );
          return saved
            ? {
                ...term,
                isAgreed: saved.isAgreed,
                agreedVersion: saved.version,
              }
            : term;
        });
      }
      await completeEmployerOnboarding(attemptId, request);
      attemptRef.current = null;
      setAttempt(null);
      setIsComplete(true);
      // 완료 응답은 ID와 완료 시각만 제공한다. 화면용 프로필은 실제 조회 응답으로 갱신한다.
      void loadProfile().catch(() => undefined);
    } catch (error: unknown) {
      setSubmitError(getWorkplaceCreationErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <header className="h-[86px] px-6 pt-[27px] sm:px-[54px]">
        <img src={hirelinkLogo} alt="HIRELINK" width={183} height={27} />
      </header>

      {isComplete ? <main className="mx-auto flex w-full max-w-[408px] flex-col items-center px-6 pt-36 text-center"><div aria-hidden="true" className="grid size-[120px] place-items-center rounded-full bg-[#b8ebdd] text-[64px] font-semibold text-[#00b894]">✓</div><h1 className="mt-9 text-[28px] font-medium text-[#1d1f20]">회원 정보 입력이 완료되었어요</h1><p className="mt-3 text-base text-[#55595b]">첫 공고를 등록하고 조건에 맞는 유학생을 만나보세요</p><button type="button" onClick={() => navigate('/employer/dashboard', { replace: true })} className="mt-10 h-12 w-full rounded-xl bg-[#00b894] text-sm font-semibold text-white">대시보드로 가기</button></main> : <main className="mx-auto w-full max-w-[588px] px-6 pt-9 pb-20">
        <h1 className="text-center text-[32px] leading-[45px] font-semibold tracking-[-0.32px] text-[#171719]">
          회원 정보 입력
        </h1>
        <StepProgress step={step} />

        {step === 1 ? (
          <section className="mt-14">
            <label className="block">
              <FieldLabel>이름</FieldLabel>
              <input
                type="text"
                value={form.manager.name}
                onChange={(event) => updateManager('name', event.target.value)}
                placeholder="이름을 입력해주세요"
                className={inputClassName}
              />
            </label>

            <div className="mt-6">
              <FieldLabel>전화번호</FieldLabel>
              <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-2">
                <SplitNumberInput
                  parts={form.manager.phoneParts}
                  lengths={[3, 4, 4]}
                  label="전화번호"
                  onChange={handlePhonePartChange}
                />
                <button
                  type="button"
                  disabled={
                    !isPhoneComplete || isPhoneVerified || isPhoneRequesting
                  }
                  onClick={handleRequestPhoneVerification}
                  className="h-[58px] cursor-pointer rounded-xl bg-[#00b894] text-base font-semibold text-white transition-colors hover:bg-[#00a886] disabled:cursor-not-allowed disabled:bg-[#e1e2e4] disabled:text-[#8b95a1]"
                >
                  {isPhoneVerified
                    ? '완료'
                    : isPhoneRequesting
                      ? '전송 중'
                      : isVerificationRequested
                        ? '재전송'
                        : '인증'}
                </button>
              </div>
              {phoneVerificationError && !isVerificationRequested && (
                <p role="alert" className="mt-1.5 text-xs text-[#e11e1e]">
                  {phoneVerificationError}
                </p>
              )}
              {phoneVerificationMessage && !isVerificationRequested && (
                <p className="mt-1.5 text-xs text-[#007a63]">{phoneVerificationMessage}</p>
              )}
            </div>

            {isVerificationRequested && (
              <div className="mt-6">
                <FieldLabel>인증번호 입력</FieldLabel>
                <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.manager.verificationCode}
                    onChange={(event) =>
                      handleVerificationCodeChange(event.target.value)
                    }
                    placeholder="인증번호 6자리를 입력해주세요"
                    aria-label="인증번호"
                    className={inputClassName}
                  />
                  <button
                    type="button"
                    disabled={
                      form.manager.verificationCode.length !== 6 ||
                      isVerificationExpired ||
                      isPhoneVerifying ||
                      isPhoneVerified
                    }
                    onClick={handleVerifyPhone}
                    className="h-[58px] cursor-pointer rounded-xl bg-[#00b894] text-base font-semibold text-white transition-colors hover:bg-[#00a886] disabled:cursor-not-allowed disabled:bg-[#e1e2e4] disabled:text-[#8b95a1]"
                  >
                    {isPhoneVerified
                      ? '확인 완료'
                      : isPhoneVerifying
                        ? '확인 중'
                        : '확인'}
                  </button>
                </div>
                <p
                  className={`mt-1.5 text-xs font-medium ${isPhoneVerified ? 'text-[#007a63]' : isVerificationExpired ? 'text-[#e11e1e]' : 'text-[#70737c]'}`}
                >
                  {isPhoneVerified
                    ? (phoneVerificationMessage ?? '인증이 완료되었어요.')
                    : isVerificationExpired
                      ? '인증번호가 만료됐어요. 다시 요청해 주세요.'
                      : `${phoneVerificationMessage ?? '인증번호가 전송되었어요.'} 남은 시간 ${formatRemainingTime(verificationRemainingSeconds)}`}
                </p>
                {phoneVerificationError && (
                  <p role="alert" className="mt-1 text-xs text-[#e11e1e]">
                    {phoneVerificationError}
                  </p>
                )}
              </div>
            )}

            <div className="mt-6">
              <FormSelect<ReferralSourceCode>
                label="처음 알게 된 경로"
                value={form.manager.referralSource}
                options={REFERRAL_SOURCE_OPTIONS}
                placeholder="경로를 선택해주세요"
                name="referral"
                openSelect={openSelect}
                onOpenSelect={setOpenSelect}
                onChange={(value) => updateManager('referralSource', value)}
              />
            </div>

            {submitError && <p role="alert" className="mt-6 text-right text-sm text-[#e11e1e]">{submitError}</p>}
            <div className="mt-10 flex justify-end">
              <button
                type="button"
                disabled={
                  !isStepOneComplete || isPhoneRequesting || isPhoneVerifying || isStartingAttempt
                }
                onClick={() => void handleNextStep()}
                className="h-[58px] w-40 cursor-pointer rounded-xl bg-[#00b894] text-lg font-semibold text-white transition-colors hover:bg-[#00a886] disabled:cursor-not-allowed disabled:bg-[#e1e2e4] disabled:text-[#8b95a1]"
              >
                다음
              </button>
            </div>
          </section>
        ) : (
          <section className="mt-14">
            <label className="block">
              <FieldLabel>사업장명</FieldLabel>
              <input
                type="text"
                value={form.business.name}
                onChange={(event) => updateBusiness('name', event.target.value)}
                placeholder="사업장명을 입력해주세요"
                className={inputClassName}
              />
            </label>

            <div className="mt-6">
              <FieldLabel>사업자등록증</FieldLabel>
              <p className="mb-2 text-[13px] text-[#70737c]">
                5MB 이하의 PDF, JPG, PNG 파일만 올릴 수 있어요
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={handleFileChange}
                className="sr-only"
              />
              <button
                type="button"
                disabled={!attempt || isOcrLoading || isSubmitting || isStartingAttempt}
                onClick={() => fileInputRef.current?.click()}
                className="flex h-[58px] w-full cursor-pointer items-center justify-center rounded-[10px] border border-dashed border-[rgba(112,115,124,0.32)] bg-white px-4 text-base font-medium text-[#171719] transition-colors hover:bg-[#f7f7f8] disabled:cursor-not-allowed disabled:bg-[#f7f7f8] disabled:text-[#8b95a1]"
              >
                <span className="max-w-full truncate">
                  {isOcrLoading
                    ? 'OCR 확인 중'
                    : (form.business.registrationFile?.name ?? '업로드하기')}
                </span>
              </button>
              {fileError && (
                <p role="alert" className="mt-1.5 text-xs text-[#e11e1e]">
                  {fileError}
                </p>
              )}
              {ocrMessage && (
                <p role="status" className="mt-1.5 text-xs text-[#008f73]">
                  {ocrMessage}
                </p>
              )}
            </div>

            <div className="mt-6">
              <FieldLabel>사업자 등록 번호</FieldLabel>
              <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-2">
                <SplitNumberInput
                  parts={form.business.registrationNumberParts}
                  lengths={[3, 2, 5]}
                  label="사업자 등록 번호"
                  onChange={handleRegistrationNumberChange}
                />
                <button
                  type="button"
                  disabled={
                    !isRegistrationNumberComplete ||
                    !isOcrComplete || !attempt ||
                    isRegistrationChecked ||
                    isRegistrationChecking
                  }
                  onClick={handleRegistrationCheck}
                  className="h-[58px] cursor-pointer rounded-xl bg-[#00b894] text-base font-semibold text-white transition-colors hover:bg-[#00a886] disabled:cursor-not-allowed disabled:bg-[#e1e2e4] disabled:text-[#8b95a1]"
                >
                  {isRegistrationChecking
                    ? '조회 중'
                    : isRegistrationChecked
                      ? '조회 완료'
                      : '조회'}
                </button>
              </div>
              {registrationMessage && (
                <p role="status" className="mt-1.5 text-xs text-[#008f73]">
                  {registrationMessage}
                </p>
              )}
              {registrationError && (
                <p role="alert" className="mt-1.5 text-xs text-[#e11e1e]">
                  {registrationError}
                </p>
              )}
            </div>

            <div className="mt-6">
              <FieldLabel>사업장 주소</FieldLabel>
              <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-2">
                <input
                  value={form.business.address}
                  onChange={(event) =>
                    applyBusinessAutofill({ address: event.target.value })
                  }
                  placeholder="오른쪽 버튼을 눌러 주소를 검색해주세요"
                  className={inputClassName}
                />
                <button
                  type="button"
                  onClick={() => {
                    setOpenSelect(null);
                    setIsAddressModalOpen(true);
                  }}
                  className="h-[58px] cursor-pointer rounded-xl border border-[rgba(112,115,124,0.32)] bg-white text-base font-medium text-[#171719] transition-colors hover:bg-[#f4f4f5]"
                >
                  검색
                </button>
              </div>
              <input
                type="text"
                value={form.business.detailAddress}
                onChange={(event) =>
                  updateBusiness('detailAddress', event.target.value)
                }
                placeholder="상세 주소를 입력해주세요"
                aria-label="상세 주소"
                className={`${inputClassName} mt-2`}
              />
            </div>

            <div className="mt-6">
              <FormSelect<EmployerIndustryCode>
                label="업종"
                value={form.business.industry}
                options={EMPLOYER_INDUSTRY_OPTIONS}
                placeholder="업종을 선택해주세요"
                name="industry"
                openSelect={openSelect}
                onOpenSelect={setOpenSelect}
                onChange={(value) => updateBusiness('industry', value)}
              />
            </div>

            <div className="mt-6">
              <FormSelect<EmployeeCountCode>
                label="직원 수"
                value={form.business.employeeCount}
                options={EMPLOYEE_COUNT_OPTIONS}
                placeholder="직원 수 범위를 선택해주세요"
                name="employeeCount"
                openSelect={openSelect}
                onOpenSelect={setOpenSelect}
                onChange={(value) => updateBusiness('employeeCount', value)}
              />
            </div>

            <div className="mt-8">
              <FieldLabel>약관을 확인해주세요</FieldLabel>
              <label className="flex h-[58px] cursor-pointer items-center gap-2.5 rounded-[10px] border border-[rgba(112,115,124,0.16)] px-4 text-base font-medium text-[#171719]">
                <AgreementCheckbox
                  checked={Object.values(form.agreements).every(Boolean)}
                  ariaLabel="모든 약관 동의"
                  onChange={(checked) => {
                    setForm((current) => ({
                      ...current,
                      agreements: {
                        terms: checked,
                        privacy: checked,
                        marketing: checked,
                      },
                    }));
                  }}
                />
                모든 약관에 동의합니다
              </label>
              <div className="mt-1 rounded-[10px] border border-[#e1e2e4] px-4 py-4">
                {TERM_AGREEMENTS.map(({ field, label }) => (
                  <div
                    key={field}
                    className="flex items-center gap-2.5 py-1 text-sm font-medium text-[#70737c]"
                  >
                    <label className="flex flex-1 cursor-pointer items-center gap-2.5"><AgreementCheckbox
                      checked={form.agreements[field]}
                      ariaLabel={label}
                      onChange={(checked) =>
                        handleAgreementChange(field, checked)
                      }
                    />
                    <span>{label}</span></label>
                    <button type="button" onClick={() => setTermDetail(field === 'terms' ? 'service' : field === 'privacy' ? 'collection' : 'marketing')} aria-label={`${label} 상세 보기`} className="px-2 text-xl text-[#aeb4bc]">›</button>
                  </div>
                ))}
                <button type="button" onClick={() => setTermDetail('third-party')} className="flex w-full items-center justify-between py-2 text-left text-sm text-[#70737c]">[필수] 개인정보 제3자 제공 동의 <span className="px-2 text-xl text-[#aeb4bc]">›</span></button>
                <button type="button" onClick={() => setTermDetail('privacy')} className="flex w-full items-center justify-between border-t border-[#f3f4f4] py-2 text-left text-sm text-[#70737c]">개인정보 처리방침 <span className="px-2 text-xl text-[#aeb4bc]">›</span></button>
                <p className="mt-2 text-xs text-[#707577]">제3자 제공 동의는 현재 저장 기능이 연결되지 않았어요.</p>
              </div>
            </div>

            {submitError && (
              <p
                role="alert"
                className="mt-6 text-right text-sm text-[#e11e1e]"
              >
                {submitError}
              </p>
            )}

            <div className="mt-10 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setOpenSelect(null);
                  setStep(1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="h-[58px] w-40 cursor-pointer rounded-xl border border-[rgba(112,115,124,0.32)] bg-white text-lg font-medium text-[#171719] transition-colors hover:bg-[#f4f4f5]"
              >
                이전
              </button>
              <button
                type="button"
                disabled={
                  !isStepTwoComplete ||
                  isOcrLoading ||
                  isRegistrationChecking ||
                  isSubmitting
                }
                onClick={handleComplete}
                className="h-[58px] w-40 cursor-pointer rounded-xl bg-[#00b894] text-lg font-semibold text-white transition-colors hover:bg-[#00a886] disabled:cursor-not-allowed disabled:bg-[#e1e2e4] disabled:text-[#8b95a1]"
              >
                {isSubmitting ? '등록 중' : '완료'}
              </button>
            </div>
          </section>
        )}
      </main>}

      {isAddressModalOpen && (
        <EmployerAddressSearchModal
          addresses={EMPLOYER_ADDRESS_MOCKS}
          onClose={() => setIsAddressModalOpen(false)}
          onSelect={(address) => {
            applyBusinessAutofill({ address: address.roadAddress });
            setIsAddressModalOpen(false);
          }}
        />
      )}
      {termDetail && <div role="dialog" aria-modal="true" aria-label="약관 상세" className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-6"><div className="w-full max-w-[720px] rounded-2xl bg-white p-8 shadow-xl"><div className="max-h-[60vh] overflow-y-auto"><EmployerTermContent termId={termDetail} /></div><div className="mt-6 flex justify-end"><button type="button" onClick={() => setTermDetail(null)} className="h-12 w-40 rounded-xl bg-[#00b894] text-sm font-semibold text-white">확인</button></div></div></div>}
    </div>
  );
}

export default EmployerOnboardingPage;
