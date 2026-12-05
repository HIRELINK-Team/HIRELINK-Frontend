import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isNewStudentBadgeActivation } from '../../utils/studentBadgeTransition';
import { getAuthSessionVersion, subscribeToAccessTokenChange } from '../../api/accessToken';
import { IS_DEMO_MODE } from '../../config/demoMode';
import { studentDataSource } from '../../services/studentDataSource';

import backIcon from '../../assets/icons/student/documents/back.svg';
import { AlienRegistrationCamera } from '../../components/student/documents/AlienRegistrationCamera';
import { AlienRegistrationInformation } from '../../components/student/documents/AlienRegistrationInformation';
import { DocumentBadgeIssued } from '../../components/student/documents/DocumentBadgeIssued';
import { DocumentManagementGuide } from '../../components/student/documents/DocumentManagementGuide';
import {
  DocumentRecognitionLoading,
  type DocumentRecognitionKind,
} from '../../components/student/documents/DocumentRecognitionLoading';
import { DocumentRegistrationList } from '../../components/student/documents/DocumentRegistrationList';
import { EnrollmentCertificateCamera } from '../../components/student/documents/EnrollmentCertificateCamera';
import { EnrollmentCertificateComplete } from '../../components/student/documents/EnrollmentCertificateComplete';
import { EnrollmentCertificateInformation } from '../../components/student/documents/EnrollmentCertificateInformation';
import { EnrollmentCertificateReview } from '../../components/student/documents/EnrollmentCertificateReview';
import { StudentBottomNavigation } from '../../components/student/navigation/StudentBottomNavigation';
import { TranscriptCamera } from '../../components/student/documents/TranscriptCamera';
import { TranscriptComplete } from '../../components/student/documents/TranscriptComplete';
import { TranscriptInformation } from '../../components/student/documents/TranscriptInformation';
import { TranscriptReview } from '../../components/student/documents/TranscriptReview';
import { TopikCamera } from '../../components/student/documents/TopikCamera';
import { TopikComplete } from '../../components/student/documents/TopikComplete';
import { TopikInformation } from '../../components/student/documents/TopikInformation';
import { TopikReview } from '../../components/student/documents/TopikReview';
import { AlienRegistrationBackCamera } from '../../components/student/onboarding/AlienRegistrationBackCamera';
import {
  AlienRegistrationBackInfo,
  type AlienRegistrationBackInfoValues,
} from '../../components/student/onboarding/AlienRegistrationBackInfo';
import { AlienRegistrationBackGuide } from '../../components/student/onboarding/AlienRegistrationBackGuide';
import { AlienRegistrationFrontComplete } from '../../components/student/onboarding/AlienRegistrationFrontComplete';
import { AlienRegistrationFrontInfo } from '../../components/student/onboarding/AlienRegistrationFrontInfo';
import { AlienRegistrationValidationModal } from '../../components/student/onboarding/AlienRegistrationValidationModal';
import { AlienRegistrationBUpload } from '../../components/student/onboarding/AlienRegistrationBUpload';
import {
  confirmRegistrationRenewal,
  getStudentRegistration,
  submitRegistrationRenewalBack,
  submitRegistrationRenewalFront,
  submitRegistrationRenewalStayDocument,
  type RegistrationRenewalFront,
  type RegistrationRenewalVerification,
} from '../../api/student/studentRegistrationRenewal';
import type { AlienRegistrationFormValues } from '../../components/student/onboarding/AlienRegistrationEdit';
import {
  STUDENT_ALIEN_REGISTRATION_DETAILS,
  STUDENT_BASIC_DOCUMENTS,
} from '../../mocks/studentDocuments';
import type { StudentNavigationTab } from '../../types/studentHome';
import {
  confirmEnrollmentCertificate,
  getEnrollmentCertificate,
  previewEnrollmentCertificate,
} from '../../api/studentEnrollment';
import { getApiErrorResponse, getApiErrorStatus } from '../../api/errors';
import {
  getAcademicDocument,
  previewAcademicDocument,
  confirmAcademicDocument,
  type AcademicDocument,
  type AcademicKind,
} from '../../api/student/academicDocuments';
import {
  getDocumentCompletion,
  getStudentBadge,
  type StudentDocumentCompletion,
} from '../../api/student/studentDocumentStatus';
import type {
  EnrollmentPreviewResponse,
  EnrollmentDocumentResponse,
  StudentDocument,
} from '../../types/studentDocument';

export type StudentDocumentManagementView =
  | 'guide'
  | 'registration'
  | 'alien-information'
  | 'alien-camera'
  | 'alien-front-info'
  | 'alien-back-guide'
  | 'alien-back-camera'
  | 'alien-back-info'
  | 'alien-pdf'
  | 'alien-complete'
  | 'enrollment-information'
  | 'enrollment-camera'
  | 'enrollment-review'
  | 'enrollment-complete'
  | 'transcript-information'
  | 'transcript-camera'
  | 'transcript-review'
  | 'transcript-complete'
  | 'topik-information'
  | 'topik-camera'
  | 'topik-review'
  | 'topik-complete'
  | 'badge-issued';

const ALIEN_REGISTRATION_VALUES: AlienRegistrationFormValues = {
  name: STUDENT_ALIEN_REGISTRATION_DETAILS[0]?.value ?? '-',
  nationality: STUDENT_ALIEN_REGISTRATION_DETAILS[1]?.value ?? '-',
  residenceQualification: STUDENT_ALIEN_REGISTRATION_DETAILS[2]?.value ?? '-',
  registrationNumber: STUDENT_ALIEN_REGISTRATION_DETAILS[4]?.value ?? '-',
  issueDate: '-',
  serialNumber: '-',
  expiryDate:
    STUDENT_ALIEN_REGISTRATION_DETAILS[3]?.value.split(' - ')[1] ?? '-',
};

const ALIEN_REGISTRATION_BACK_VALUES: AlienRegistrationBackInfoValues = {
  permissionDate: '-',
  expirationDate: ALIEN_REGISTRATION_VALUES.expiryDate,
  reportDate: '-',
  serialNumber: '-',
};

type StudentDocumentManagementPageProps = {
  alienRegistrationInvalid?: boolean;
  onAlienRegistrationInvalidDismiss?: () => void;
  documentCompletion?: Partial<Record<StudentDocument['id'], boolean>>;
  documentRegistrationDates?: Partial<Record<StudentDocument['id'], string>>;
  initialView?: StudentDocumentManagementView;
  onDocumentComplete?: (
    documentId: StudentDocument['id'],
    registeredAt: string,
  ) => void;
  onDocumentClick?: (document: StudentDocument) => void;
  onDocumentFlowExit?: () => void;
  onExit?: () => void;
  onGuideStart?: () => void;
  onBadgeConfirm?: () => void;
  onTabChange?: (tab: StudentNavigationTab) => void;
};

export default function StudentDocumentManagementPage(props: StudentDocumentManagementPageProps) {
  const [session, setSession] = useState(getAuthSessionVersion);
  useEffect(() => {
    const unsubscribe = subscribeToAccessTokenChange(() => setSession(getAuthSessionVersion()));
    return () => { unsubscribe(); };
  }, []);
  return <StudentDocumentManagementContent key={session} session={session} {...props} />;
}

function StudentDocumentManagementContent({
  session,
  alienRegistrationInvalid = false,
  onAlienRegistrationInvalidDismiss,
  documentCompletion,
  documentRegistrationDates: externalDocumentRegistrationDates,
  initialView = 'guide',
  onDocumentComplete,
  onDocumentClick,
  onDocumentFlowExit,
  onExit,
  onGuideStart,
  onBadgeConfirm,
  onTabChange,
}: StudentDocumentManagementPageProps & { session: number }) {
  const { t } = useTranslation();
  const [view, setView] = useState<StudentDocumentManagementView>(initialView);
  const [demoRecognition, setDemoRecognition] = useState<{
    documentKind: DocumentRecognitionKind;
    nextView: StudentDocumentManagementView;
  } | null>(null);
  useEffect(() => {
    if (!IS_DEMO_MODE || !demoRecognition) return;
    const timeoutId = window.setTimeout(() => {
      setView(demoRecognition.nextView);
      setDemoRecognition(null);
    }, 1000);
    return () => window.clearTimeout(timeoutId);
  }, [demoRecognition]);
  const [serverCompletion, setServerCompletion] =
    useState<StudentDocumentCompletion | null>(null);
  const [completionError, setCompletionError] = useState(false);
  const [completionAttempt, setCompletionAttempt] = useState(0);
  const beforeDocumentChange = useRef<{ completion: StudentDocumentCompletion; active: boolean } | null>(null);
  const renewalConfirmed = useRef(false);
  const pageActive = useRef(false);
  const statusRevision = useRef(0);
  useEffect(() => {
    pageActive.current = true;
    return () => { pageActive.current = false; };
  }, []);
  const captureBeforeDocumentChange = async () => {
    const [completion, badge] = await Promise.all([getDocumentCompletion(), getStudentBadge()]);
    if (!pageActive.current || getAuthSessionVersion() !== session) throw new Error('Session changed');
    statusRevision.current += 1;
    beforeDocumentChange.current = { completion, active: badge.active };
  };
  useEffect(() => {
    if (view !== 'badge-issued' || IS_DEMO_MODE) return;
    let active = true;
    let pending = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = async () => {
      if (!active || pending || document.visibilityState === 'hidden') return;
      pending = true;
      try {
        const [completion, badge] = await Promise.all([getDocumentCompletion(), getStudentBadge()]);
        if (!active || getAuthSessionVersion() !== session) return;
        setServerCompletion(completion);
        if (!badge.active || completion.completionPercentage !== 100) setView('registration');
      } catch {
        if (active && getAuthSessionVersion() === session) setView('registration');
      } finally {
        pending = false;
        if (active) timer = setTimeout(() => void check(), 5000);
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        if (timer) clearTimeout(timer);
        void check();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    timer = setTimeout(() => void check(), 5000);
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [view, session]);
  const [registrationDate, setRegistrationDate] = useState<string | null>(null);
  const [registrationDateError, setRegistrationDateError] = useState(false);
  const [registrationDateAttempt, setRegistrationDateAttempt] = useState(0);
  useEffect(() => {
    if (IS_DEMO_MODE || !serverCompletion?.registrationIncluded) return;
    let active = true;
    void getStudentRegistration()
      .then((registration) => {
        if (
          typeof registration.registeredAt !== 'string' ||
          !registration.registeredAt.trim() ||
          Number.isNaN(Date.parse(registration.registeredAt))
        )
          throw new Error('Invalid registration date');
        if (active && getAuthSessionVersion() === session) {
          setRegistrationDate(registration.registeredAt);
          setRegistrationDateError(false);
        }
      })
      .catch(() => {
        if (active && getAuthSessionVersion() === session) {
          setRegistrationDateError(true);
        }
      });
    return () => {
      active = false;
    };
  }, [registrationDateAttempt, serverCompletion, session]);
  useEffect(() => {
    if (IS_DEMO_MODE) return;
    let active = true;
    const revision = statusRevision.current;
    void getDocumentCompletion()
      .then((result) => {
        if (active && revision === statusRevision.current && getAuthSessionVersion() === session) {
          setServerCompletion(result);
          setCompletionError(false);
        }
      })
      .catch(() => {
        if (active && getAuthSessionVersion() === session) setCompletionError(true);
      });
    return () => {
      active = false;
    };
  }, [completionAttempt, session]);
  const [enrollmentLookup, setEnrollmentLookup] = useState<
    | { status: 'loading' | 'error'; document: EnrollmentDocumentResponse | null }
    | { status: 'loaded'; document: EnrollmentDocumentResponse | null }
  >({ status: IS_DEMO_MODE ? 'loaded' : 'loading', document: null });

  const [enrollmentAttempt, setEnrollmentAttempt] = useState(0);
  useEffect(() => {
    if (
      IS_DEMO_MODE || !serverCompletion ||
      (initialView !== 'guide' && initialView !== 'registration')
    )
      return;
    let active = true;
    getEnrollmentCertificate()
      .then((document) => {
        if (active && getAuthSessionVersion() === session) setEnrollmentLookup({ status: 'loaded', document });
      })
      .catch((error: unknown) => {
        if (!active || getAuthSessionVersion() !== session) return;
        if (getApiErrorStatus(error) === 404 && !serverCompletion.enrollmentIncluded) {
          setEnrollmentLookup({ status: 'loaded', document: null });
        } else {
          setEnrollmentLookup((current) => ({ status: 'error', document: current.document }));
        }
      });
    return () => {
      active = false;
    };
  }, [initialView, serverCompletion, enrollmentAttempt, session]);
  const [enrollmentPreview, setEnrollmentPreview] =
    useState<EnrollmentPreviewResponse | null>(null);
  const [enrollmentError, setEnrollmentError] = useState<string | null>(null);
  const [confirmedEnrollment, setConfirmedEnrollment] =
    useState<EnrollmentDocumentResponse | null>(null);
  const [enrollmentConfirmError, setEnrollmentConfirmError] = useState<
    string | null
  >(null);
  const [isEnrollmentConfirming, setIsEnrollmentConfirming] = useState(false);
  const enrollmentConfirming = useRef(false);
  const [isEnrollmentUploading, setIsEnrollmentUploading] = useState(false);
  const enrollmentRequestId = useRef(0);
  const enrollmentUploading = useRef(false);
  const documentCompletionPending = useRef(false);
  const [academicPreview, setAcademicPreview] =
    useState<AcademicDocument | null>(null);
  const [academicDocuments, setAcademicDocuments] = useState<
    Partial<Record<AcademicKind, AcademicDocument>>
  >({});
  const [academicError, setAcademicError] = useState<string | null>(null);
  const [academicLookupError, setAcademicLookupError] = useState<Partial<Record<AcademicKind, boolean>>>({});
  const [academicLookupAttempt, setAcademicLookupAttempt] = useState(0);
  const [academicBusy, setAcademicBusy] = useState(false);
  const [confirmedAcademic, setConfirmedAcademic] =
    useState<AcademicKind | null>(null);
  const academicRequest = useRef(0);
  const academicPending = useRef(false);

  useEffect(
    () => () => {
      academicRequest.current += 1;
      enrollmentRequestId.current += 1;
    },
    [],
  );

  useEffect(() => {
    if (IS_DEMO_MODE || !serverCompletion) return;
    let active = true;
    const request = academicRequest.current;
    const kinds: AcademicKind[] = [];
    if (serverCompletion.transcriptIncluded) kinds.push('transcript');
    if (serverCompletion.topikIncluded) kinds.push('topik');
    for (const kind of kinds)
      void getAcademicDocument(kind)
        .then((data) => {
          if (
            active &&
            getAuthSessionVersion() === session &&
            request === academicRequest.current &&
            data.documentType === kind.toUpperCase() &&
            data.registeredAt
          ) {
            setAcademicDocuments((current) => ({ ...current, [kind]: data }));
            setAcademicLookupError((current) => ({ ...current, [kind]: false }));
          }
        })
        .catch(() => {
          if (active && getAuthSessionVersion() === session && request === academicRequest.current)
            setAcademicLookupError((current) => ({ ...current, [kind]: true }));
        });
    return () => {
      active = false;
    };
  }, [serverCompletion, academicLookupAttempt, session]);

  const resetAcademic = (nextView: StudentDocumentManagementView) => {
    academicRequest.current += 1;
    academicPending.current = false;
    setAcademicBusy(false);
    setAcademicPreview(null);
    setAcademicError(null);
    setView(nextView);
  };
  const uploadAcademic = (kind: AcademicKind, file: File) => {
    if (academicPending.current) return;
    setAcademicError(null);
    if (
      !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setAcademicError('5MB 이하 PDF, JPG, PNG 파일을 선택해 주세요.');
      return;
    }
    const request = ++academicRequest.current;
    academicPending.current = true;
    setAcademicBusy(true);
    setConfirmedAcademic(null);
    void previewAcademicDocument(kind, file)
      .then((data) => {
        if (request !== academicRequest.current) return;
        const value =
          kind === 'transcript'
            ? data.extracted?.averageGpa
            : data.extracted?.topikLevel;
        if (
          data.documentType !== kind.toUpperCase() ||
          !data.draftId ||
          typeof value !== 'number' ||
          !Number.isFinite(value) ||
          (kind === 'topik' &&
            (!Number.isInteger(value) || value < 1 || value > 6))
        )
          throw new Error(
            '서류 인식 결과가 올바르지 않아요. 다시 업로드해 주세요.',
          );
        setAcademicPreview(data);
        setView(kind === 'transcript' ? 'transcript-review' : 'topik-review');
      })
      .catch((error: unknown) => {
        if (pageActive.current && getAuthSessionVersion() === session && request === academicRequest.current)
          setAcademicError(
            getApiErrorResponse(error)?.message ??
              (error instanceof Error && !getApiErrorStatus(error)
                ? error.message
                : '서류 업로드에 실패했어요. 다시 시도해 주세요.'),
          );
      })
      .finally(() => {
        if (request === academicRequest.current) {
          academicPending.current = false;
          setAcademicBusy(false);
        }
      });
  };
  const confirmAcademic = (kind: AcademicKind) => {
    if (!academicPreview?.draftId || academicPending.current) return;
    academicPending.current = true;
    setAcademicBusy(true);
    setAcademicError(null);
    const request = ++academicRequest.current;
    void captureBeforeDocumentChange()
      .then(() => {
        if (request !== academicRequest.current || getAuthSessionVersion() !== session) throw new Error('Session changed');
        return confirmAcademicDocument(kind, academicPreview.draftId!);
      })
      .then(async (data) => {
        if (request !== academicRequest.current) return;
        if (
          data.documentType !== kind.toUpperCase() ||
          data.draftId !== null ||
          !data.registeredAt
        )
          throw new Error(
            '등록 결과를 확인하지 못했어요. 서류 상태를 다시 확인해 주세요.',
          );
        setConfirmedAcademic(kind);
        setAcademicDocuments((current) => ({ ...current, [kind]: data }));
        try {
          const [completion] = await Promise.all([
            getDocumentCompletion(),
            getStudentBadge(),
          ]);
          if (request === academicRequest.current)
            setServerCompletion(completion);
        } catch {
          if (request === academicRequest.current)
            window.alert(
              '등록은 완료되었지만 서류와 배지 상태를 불러오지 못했어요. 다시 확인해 주세요.',
            );
        }
        if (request !== academicRequest.current) return;
        setView(
          kind === 'transcript' ? 'transcript-complete' : 'topik-complete',
        );
      })
      .catch((error: unknown) => {
        if (pageActive.current && getAuthSessionVersion() === session && request === academicRequest.current)
          setAcademicError(
            getApiErrorResponse(error)?.message ??
              (error instanceof Error && !getApiErrorStatus(error)
                ? error.message
                : '서류 등록에 실패했어요. 다시 시도해 주세요.'),
          );
      })
      .finally(() => {
        if (request === academicRequest.current) {
          academicPending.current = false;
          setAcademicBusy(false);
        }
      });
  };
  const [renewalFront, setRenewalFront] =
    useState<RegistrationRenewalFront | null>(null);
  const [renewalBack, setRenewalBack] =
    useState<RegistrationRenewalVerification | null>(null);
  const renewalBusy = useRef(false);
  const renewalRequestId = useRef(0);
  const [renewalLoading, setRenewalLoading] = useState(false);
  useEffect(
    () => () => {
      renewalRequestId.current += 1;
    },
    [],
  );
  const runRenewal = async (
    action: (isCurrent: () => boolean) => Promise<void>,
  ) => {
    if (renewalBusy.current) return;
    const request = ++renewalRequestId.current;
    const isCurrent = () => request === renewalRequestId.current;
    renewalBusy.current = true;
    setRenewalLoading(true);
    try {
      await action(isCurrent);
    } catch (error) {
      if (!pageActive.current || getAuthSessionVersion() !== session) return;
      if (!isCurrent()) return;
      window.alert(
        getApiErrorResponse(error)?.message ??
          (error instanceof Error && !getApiErrorStatus(error)
            ? error.message
            : '등록증 정보를 처리하지 못했어요. 다시 시도해 주세요.'),
      );
    } finally {
      if (isCurrent()) {
        renewalBusy.current = false;
        setRenewalLoading(false);
      }
    }
  };
  const validateRenewalFile = (file: File, pdf = false) => {
    if (file.size > 5 * 1024 * 1024)
      throw new Error('파일 크기는 5MB 이하여야 해요.');
    if (
      !(pdf
        ? ['application/pdf']
        : ['image/jpeg', 'image/png', 'image/webp']
      ).includes(file.type)
    )
      throw new Error(
        pdf
          ? 'PDF 파일을 선택해 주세요.'
          : 'JPG, PNG 또는 WEBP 파일을 선택해 주세요.',
      );
  };
  const uploadFront = (file: File) =>
    void runRenewal(async (isCurrent) => {
      validateRenewalFile(file);
      setRenewalFront(null);
      setRenewalBack(null);
      const result = await submitRegistrationRenewalFront(file);
      if (!isCurrent()) return;
      if (
        !result.renewalId ||
        !result.name ||
        !result.nationalityCode ||
        !result.visaCode ||
        !result.registrationNumber ||
        !result.issueDate
      )
        throw new Error(
          '앞면 인식 결과가 완전하지 않아요. 다시 촬영해 주세요.',
        );
      setRenewalFront(result);
      setView('alien-front-info');
    });
  const uploadBack = (file: File) =>
    void runRenewal(async (isCurrent) => {
      validateRenewalFile(file);
      if (!renewalFront?.renewalId)
        throw new Error('앞면부터 다시 촬영해 주세요.');
      const result = await submitRegistrationRenewalBack(
        renewalFront.renewalId,
        file,
      );
      if (!isCurrent()) return;
      if (
        result.renewalId !== renewalFront.renewalId ||
        result.cardVerified !== true ||
        typeof result.requiresStayDocument !== 'boolean' ||
        !result.stayExpiresOn ||
        !(
          (typeof result.serialNumber === 'string' &&
            /^\d{11}$/.test(result.serialNumber)) ||
          (result.serialNumber === null &&
            !!renewalFront.issueDate &&
            renewalFront.issueDate < '2011-01-01')
        )
      )
        throw new Error(
          '뒷면 확인 결과가 완전하지 않아요. 앞면부터 다시 촬영해 주세요.',
        );
      setRenewalBack(result);
      setView('alien-back-info');
    });
  const uploadPdf = (file: File) =>
    void runRenewal(async (isCurrent) => {
      validateRenewalFile(file, true);
      if (!renewalFront?.renewalId)
        throw new Error('앞면부터 다시 촬영해 주세요.');
      const result = await submitRegistrationRenewalStayDocument(
        renewalFront.renewalId,
        file,
      );
      if (!isCurrent()) return;
      if (
        result.renewalId !== renewalFront.renewalId ||
        result.documentVerified !== true ||
        !result.stayExpiresOn
      )
        throw new Error(
          '체류기간 증빙 결과를 확인할 수 없어요. 다시 시도해 주세요.',
        );
      setRenewalBack(result);
      setView('alien-back-info');
    });
  const finishRenewal = () =>
    void runRenewal(async (isCurrent) => {
      if (!renewalFront?.renewalId || !renewalBack)
        throw new Error('앞면부터 다시 촬영해 주세요.');
      if (
        renewalBack.requiresStayDocument &&
        renewalBack.documentVerified !== true
      ) {
        setView('alien-pdf');
        return;
      }
      await captureBeforeDocumentChange();
      if (getAuthSessionVersion() !== session) return;
      const result = await confirmRegistrationRenewal(renewalFront.renewalId);
      if (getAuthSessionVersion() !== session) return;
      renewalConfirmed.current = true;
      if (!isCurrent()) return;
      onDocumentComplete?.('alien-registration-card', result.registeredAt);
      setRegistrationDateError(false);
      setRegistrationDateAttempt((attempt) => attempt + 1);
      if (result.serviceSupported === false)
        window.alert(
          result.supportMessage ||
            '갱신은 완료되었지만 현재 서비스 지원 대상이 아니에요.',
        );
      else if (typeof result.serviceSupported !== 'boolean')
        window.alert(
          '갱신은 완료되었지만 서비스 지원 여부를 확인하지 못했어요. 다시 조회해 주세요.',
        );
      try {
        const completion = await getDocumentCompletion();
        if (!isCurrent()) return;
        setServerCompletion(completion);
        await getStudentBadge();
      } catch {
        if (!isCurrent()) return;
        window.alert('갱신은 완료되었지만 서류 상태를 다시 불러오지 못했어요.');
      }
      setView('alien-complete');
    });

  const handleEnrollmentConfirm = async () => {
    if (!enrollmentPreview || enrollmentConfirming.current) return;
    if (confirmedEnrollment) {
      setView('enrollment-complete');
      return;
    }
    if (IS_DEMO_MODE) {
      setConfirmedEnrollment({
        universityName: enrollmentPreview.universityName,
        campusName: enrollmentPreview.campusName,
        gradeLevel: enrollmentPreview.gradeLevel,
        registeredAt: new Date().toISOString(),
      });
      setView('enrollment-complete');
      return;
    }
    enrollmentConfirming.current = true;
    setIsEnrollmentConfirming(true);
    setEnrollmentConfirmError(null);
    try {
      await captureBeforeDocumentChange();
      if (getAuthSessionVersion() !== session) return;
      const result = await confirmEnrollmentCertificate(
        enrollmentPreview.draftId,
      );
      if (getAuthSessionVersion() !== session) return;
      if (
        !result ||
        typeof result.universityName !== 'string' ||
        !result.universityName.trim() ||
        !(
          result.campusName === null || typeof result.campusName === 'string'
        ) ||
        !Number.isInteger(result.gradeLevel) ||
        result.gradeLevel < 1 ||
        result.gradeLevel > 4 ||
        !result.registeredAt ||
        Number.isNaN(Date.parse(result.registeredAt))
      )
        throw new Error('Invalid enrollment confirmation');
      setConfirmedEnrollment(result);
      setView('enrollment-complete');
    } catch (error) {
      if (!pageActive.current || getAuthSessionVersion() !== session) return;
      const status = getApiErrorStatus(error);
      const message = getApiErrorResponse(error)?.message;
      const messages: Record<number, string> = {
        400: '인식 결과가 올바르지 않아요. 다시 업로드해주세요.',
        401: '로그인 후 다시 시도해주세요.',
        403: '등록 권한을 확인해주세요. 온보딩을 완료해야 할 수 있어요.',
        404: '등록에 필요한 정보를 찾을 수 없어요.',
        409: '인식 결과가 만료되었거나 이미 등록되었어요. 다시 업로드해주세요.',
        422: '서류 정보를 확인할 수 없어요. 다시 업로드해주세요.',
      };
      setEnrollmentConfirmError(
        status === 422 && message
          ? message
          : (status && messages[status]) ||
              '등록하지 못했어요. 다시 시도해주세요.',
      );
    } finally {
      enrollmentConfirming.current = false;
      setIsEnrollmentConfirming(false);
    }
  };

  const handleEnrollmentUpload = async (file: File) => {
    if (enrollmentUploading.current) return;
    setEnrollmentError(null);
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      setEnrollmentError('PDF, JPG, PNG 파일만 업로드할 수 있어요.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setEnrollmentError('파일 크기는 5MB 이하여야 해요.');
      return;
    }
    if (IS_DEMO_MODE) {
      const profile = await studentDataSource.getProfile();
      if (!profile.universityName || !profile.gradeLevel) {
        setEnrollmentError('데모 프로필에 학교 또는 학년 정보가 없어요.');
        return;
      }
      setEnrollmentPreview({
        draftId: 'demo-enrollment',
        universityName: profile.universityName,
        campusName: null,
        gradeLevel: profile.gradeLevel,
        extracted: {
          universityName: profile.universityName,
          campusName: null,
          gradeLevel: profile.gradeLevel,
          semesterCount: null,
        },
      });
      setConfirmedEnrollment(null);
      setEnrollmentConfirmError(null);
      setDemoRecognition({
        documentKind: 'enrollment',
        nextView: 'enrollment-review',
      });
      return;
    }
    const requestId = ++enrollmentRequestId.current;
    enrollmentUploading.current = true;
    setIsEnrollmentUploading(true);
    try {
      const preview = await previewEnrollmentCertificate(file);
      if (requestId !== enrollmentRequestId.current) return;
      if (
        !preview ||
        !preview.draftId ||
        typeof preview.universityName !== 'string' ||
        !preview.universityName.trim() ||
        !(
          preview.campusName === null || typeof preview.campusName === 'string'
        ) ||
        !Number.isInteger(preview.gradeLevel) ||
        preview.gradeLevel < 1 ||
        preview.gradeLevel > 4 ||
        !preview.extracted ||
        typeof preview.extracted !== 'object' ||
        typeof preview.extracted.universityName !== 'string' ||
        !(preview.extracted.campusName === null || typeof preview.extracted.campusName === 'string') ||
        !(preview.extracted.gradeLevel === null || Number.isInteger(preview.extracted.gradeLevel)) ||
        !(preview.extracted.semesterCount === null || Number.isInteger(preview.extracted.semesterCount))
      )
        throw new Error('Invalid enrollment preview');
      setEnrollmentPreview(preview);
      setConfirmedEnrollment(null);
      setEnrollmentConfirmError(null);
      setView('enrollment-review');
    } catch (error) {
      if (requestId !== enrollmentRequestId.current) return;
      const status = getApiErrorStatus(error);
      const serverMessage = getApiErrorResponse(error)?.message;
      const messages: Record<number, string> = {
        400: '파일을 확인하고 다시 업로드해주세요.',
        413: '파일 크기는 5MB 이하여야 해요.',
        415: 'PDF, JPG, PNG 파일만 업로드할 수 있어요.',
        422: '서류를 인식할 수 없어요. 선명한 파일로 다시 시도해주세요.',
        502: '서류 인식 서비스에 문제가 발생했어요. 잠시 후 다시 시도해주세요.',
      };
      setEnrollmentError(
        status === 422 && serverMessage
          ? serverMessage
          : (status && messages[status]) ||
              '업로드에 실패했어요. 다시 시도해주세요.',
      );
    } finally {
      if (requestId === enrollmentRequestId.current) {
        enrollmentUploading.current = false;
        setIsEnrollmentUploading(false);
      }
    }
  };

  const handleEnrollmentCameraBack = () => {
    enrollmentRequestId.current += 1;
    enrollmentUploading.current = false;
    setIsEnrollmentUploading(false);
    setEnrollmentError(null);
    setView('enrollment-information');
  };
  const [isAlienRegistrationComplete, setIsAlienRegistrationComplete] =
    useState(true);
  const [isEnrollmentCertificateComplete, setIsEnrollmentCertificateComplete] =
    useState(false);
  const [isTranscriptComplete, setIsTranscriptComplete] = useState(true);
  const [isTopikComplete, setIsTopikComplete] = useState(true);
  const [documentRegistrationDates, setDocumentRegistrationDates] = useState<
    Partial<Record<StudentDocument['id'], string>>
  >({});

  const handleGuideBack = () => {
    onExit?.();
  };

  const handleGuideStart = () => {
    onGuideStart?.();
    setView('registration');
  };

  const handleRegistrationBack = () => {
    setView('guide');
  };

  const handleDocumentFlowExit = () => {
    if (onDocumentFlowExit) {
      onDocumentFlowExit();
      return;
    }

    setView('registration');
  };

  const handleDocumentComplete = async (documentId: StudentDocument['id']) => {
    if (documentCompletionPending.current) return;
    documentCompletionPending.current = true;
    if (!IS_DEMO_MODE) {
      const academicConfirmed =
        (documentId === 'transcript' && confirmedAcademic === 'transcript') ||
        (documentId === 'topik-transcript' && confirmedAcademic === 'topik');
      if (
        !academicConfirmed &&
        (documentId !== 'enrollment-certificate' || !confirmedEnrollment) &&
        (documentId !== 'alien-registration-card' || !renewalConfirmed.current)
      ) {
        documentCompletionPending.current = false;
        window.alert('해당 서류의 실제 등록 기능은 아직 준비 중이에요.');
        return;
      }
      try {
        const [completion, badge] = await Promise.all([
          getDocumentCompletion(),
          getStudentBadge(),
        ]);
        if (!pageActive.current || getAuthSessionVersion() !== session) return;
        setServerCompletion(completion);
        const showBadge = isNewStudentBadgeActivation(beforeDocumentChange.current, { completion, active: badge.active });
        beforeDocumentChange.current = null;
        documentCompletionPending.current = false;
        if (showBadge) {
          setView('badge-issued');
        } else {
          handleDocumentFlowExit();
        }
      } catch (error) {
        documentCompletionPending.current = false;
        if (getAuthSessionVersion() !== session) return;
        window.alert(
          getApiErrorResponse(error)?.message ??
            '등록은 완료되었지만 서류 상태를 확인하지 못했어요. 다시 확인해주세요.',
        );
      }
      return;
    }
    const now =
      documentId === 'enrollment-certificate' && confirmedEnrollment
        ? new Date(confirmedEnrollment.registeredAt)
        : new Date();
    const registeredAt = t('my.documents.registeredAt', {
      date: `${String(now.getFullYear()).slice(-2)}.${String(
        now.getMonth() + 1,
      ).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`,
    });

    if (documentId === 'alien-registration-card') {
      setIsAlienRegistrationComplete(true);
    }

    if (documentId === 'enrollment-certificate') {
      setIsEnrollmentCertificateComplete(true);
    }

    if (documentId === 'transcript') {
      setIsTranscriptComplete(true);
    }

    if (documentId === 'topik-transcript') {
      setIsTopikComplete(true);
    }

    setDocumentRegistrationDates((currentDates) => ({
      ...currentDates,
      [documentId]: registeredAt,
    }));
    onDocumentComplete?.(documentId, registeredAt);

    documentCompletionPending.current = false;
    handleDocumentFlowExit();
  };

  const handleDocumentClick = (document: StudentDocument) => {
    if (onDocumentClick) {
      onDocumentClick(document);
      return;
    }

    if (document.id === 'alien-registration-card') {
      setView('alien-information');
      return;
    }

    if (document.id === 'enrollment-certificate') {
      setView('enrollment-information');
      return;
    }

    if (document.id === 'transcript') {
      setView('transcript-information');
      return;
    }

    if (document.id === 'topik-transcript') {
      setView('topik-information');
      return;
    }
  };

  const isAlienRegistrationRegistered =
    serverCompletion?.registrationIncluded ??
    documentCompletion?.['alien-registration-card'] ??
    isAlienRegistrationComplete;
  const isEnrollmentCertificateRegistered = IS_DEMO_MODE
    ? (documentCompletion?.['enrollment-certificate'] ??
      isEnrollmentCertificateComplete)
    : serverCompletion
      ? serverCompletion.enrollmentIncluded
      : enrollmentLookup.status === 'loaded'
        ? enrollmentLookup.document !== null
        : isEnrollmentCertificateComplete;
  const isTranscriptRegistered =
    serverCompletion?.transcriptIncluded ??
    documentCompletion?.transcript ??
    isTranscriptComplete;
  const isTopikRegistered =
    serverCompletion?.topikIncluded ??
    documentCompletion?.['topik-transcript'] ??
    isTopikComplete;

  if (demoRecognition) {
    return (
      <DocumentRecognitionLoading
        documentKind={demoRecognition.documentKind}
        onBack={
          demoRecognition.documentKind === 'registration' ||
          demoRecognition.documentKind === 'enrollment'
            ? () => setDemoRecognition(null)
            : undefined
        }
      />
    );
  }

  if (view === 'badge-issued') {
    return (
      <DocumentBadgeIssued
        onConfirm={onBadgeConfirm ?? (() => setView('registration'))}
      />
    );
  }

  const basicDocuments = STUDENT_BASIC_DOCUMENTS.map((document) => {
    const registeredAt =
      (IS_DEMO_MODE
        ? externalDocumentRegistrationDates?.[document.id]
        : undefined) ??
      documentRegistrationDates[document.id] ??
      (IS_DEMO_MODE ? document.registeredAt : undefined);

    if (document.id === 'alien-registration-card') {
      return {
        ...document,
        status: isAlienRegistrationRegistered
          ? ('registered' as const)
          : ('required' as const),
        registeredAt: isAlienRegistrationRegistered
          ? IS_DEMO_MODE
            ? registeredAt
            : registrationDate
              ? t('my.documents.registeredAt', {
                  date: new Date(registrationDate)
                    .toLocaleDateString('sv-SE')
                    .slice(2)
                    .replaceAll('-', '.'),
                })
              : t(
                  registrationDateError
                    ? 'my.documents.registrationDateError'
                    : 'my.documents.registrationDateLoading',
                )
          : undefined,
      };
    }

    if (document.id === 'enrollment-certificate') {
      const enrollmentDocument = enrollmentLookup.document;
      const registrationDate = enrollmentDocument
        ? new Date(enrollmentDocument.registeredAt)
        : null;
      return {
        ...document,
        status: isEnrollmentCertificateRegistered
          ? ('registered' as const)
          : ('required' as const),
        registeredAt: registrationDate
          ? t('my.documents.registeredAt', {
              date: `${String(registrationDate.getFullYear()).slice(-2)}.${String(registrationDate.getMonth() + 1).padStart(2, '0')}.${String(registrationDate.getDate()).padStart(2, '0')}`,
            })
          : isEnrollmentCertificateRegistered
            ? registeredAt
            : undefined,
      };
    }

    if (document.id === 'transcript') {
      const date = academicDocuments.transcript?.registeredAt;
      return {
        ...document,
        status: isTranscriptRegistered
          ? ('registered' as const)
          : ('required' as const),
        registeredAt: isTranscriptRegistered
          ? date && !Number.isNaN(Date.parse(date))
            ? t('my.documents.registeredAt', {
                date: new Date(date)
                  .toLocaleDateString('sv-SE')
                  .slice(2)
                  .replaceAll('-', '.'),
              })
            : registeredAt
          : undefined,
      };
    }

    if (document.id === 'topik-transcript') {
      const date = academicDocuments.topik?.registeredAt;
      return {
        ...document,
        status: isTopikRegistered
          ? ('registered' as const)
          : ('required' as const),
        registeredAt: isTopikRegistered
          ? date && !Number.isNaN(Date.parse(date))
            ? t('my.documents.registeredAt', {
                date: new Date(date)
                  .toLocaleDateString('sv-SE')
                  .slice(2)
                  .replaceAll('-', '.'),
              })
            : registeredAt
          : undefined,
      };
    }

    return document;
  });

  if (view === 'guide') {
    return (
      <DocumentManagementGuide
        onBack={handleGuideBack}
        onStart={handleGuideStart}
      />
    );
  }

  if (!IS_DEMO_MODE && view === 'registration' && !serverCompletion) {
    return (
      <main
        className="mx-auto flex min-h-dvh max-w-[390px] flex-col items-center justify-center gap-4 bg-[#F5F5F5] p-6"
        aria-busy={!completionError}
      >
        <p>
          {completionError
            ? '서류 상태를 불러오지 못했어요.'
            : '서류 상태를 불러오는 중이에요.'}
        </p>
        {completionError ? (
          <button
            type="button"
            onClick={() => {
              setCompletionError(false);
              setCompletionAttempt((value) => value + 1);
            }}
          >
            다시 시도
          </button>
        ) : null}
        <button type="button" onClick={handleGuideBack}>
          뒤로
        </button>
      </main>
    );
  }

  if (view === 'alien-information') {
    return (
      <AlienRegistrationInformation
        onBack={handleDocumentFlowExit}
        onRegister={() => {
          setView('alien-camera');
        }}
        progressLabel="1/6"
      />
    );
  }

  if (renewalLoading)
    return (
      <DocumentRecognitionLoading
        documentKind="registration"
        onBack={() => {
          renewalRequestId.current += 1;
          renewalBusy.current = false;
          setRenewalLoading(false);
        }}
      />
    );

  if (view === 'alien-camera') {
    return (
      <AlienRegistrationCamera
        onBack={() => setView('alien-information')}
        onCapture={(file) =>
          IS_DEMO_MODE
            ? setDemoRecognition({
                documentKind: 'registration',
                nextView: 'alien-front-info',
              })
            : uploadFront(file)
        }
      />
    );
  }

  if (view === 'alien-front-info') {
    return (
      <AlienRegistrationFrontInfo
        onBack={() => setView('alien-camera')}
        onConfirm={() => setView('alien-back-guide')}
        onRetry={() => setView('alien-camera')}
        progressLabel="1/6"
        values={
          IS_DEMO_MODE
            ? ALIEN_REGISTRATION_VALUES
            : {
                name: renewalFront?.name ?? '-',
                nationality: renewalFront?.nationalityCode ?? '-',
                residenceQualification: renewalFront?.visaCode ?? '-',
                registrationNumber: renewalFront?.registrationNumber ?? '-',
                issueDate: renewalFront?.issueDate ?? '-',
                serialNumber: '-',
                expiryDate: '-',
              }
        }
      />
    );
  }

  if (view === 'alien-back-guide') {
    return (
      <AlienRegistrationBackGuide
        onBack={() => setView('alien-front-info')}
        onConfirm={() => setView('alien-back-camera')}
        progressLabel="1/6"
      />
    );
  }

  if (view === 'alien-back-camera') {
    return (
      <AlienRegistrationBackCamera
        onBack={() => setView('alien-back-guide')}
        onCapture={(file) =>
          IS_DEMO_MODE
            ? setDemoRecognition({
                documentKind: 'registration',
                nextView: 'alien-back-info',
              })
            : uploadBack(file)
        }
      />
    );
  }

  if (view === 'alien-back-info') {
    return (
      <>
        <AlienRegistrationBackInfo
          onBack={() =>
            setView(IS_DEMO_MODE ? 'alien-back-camera' : 'alien-camera')
          }
          onConfirm={() =>
            IS_DEMO_MODE ? setView('alien-complete') : finishRenewal()
          }
          onRetry={() =>
            setView(IS_DEMO_MODE ? 'alien-back-camera' : 'alien-camera')
          }
          progressLabel="1/6"
          values={
            IS_DEMO_MODE
              ? ALIEN_REGISTRATION_BACK_VALUES
              : {
                  permissionDate: '-',
                  reportDate: '-',
                  expirationDate: renewalBack?.stayExpiresOn ?? '-',
                  serialNumber: renewalBack?.serialNumber ?? '-',
                }
          }
        />

        {alienRegistrationInvalid && (
          <AlienRegistrationValidationModal
            type="invalid"
            onClose={onAlienRegistrationInvalidDismiss}
            onRetry={() => {
              onAlienRegistrationInvalidDismiss?.();
              setView('alien-back-camera');
            }}
          />
        )}
      </>
    );
  }

  if (view === 'alien-pdf')
    return (
      <AlienRegistrationBUpload
        onBack={() => setView('alien-back-info')}
        onUpload={uploadPdf}
      />
    );

  if (view === 'alien-complete') {
    return (
      <AlienRegistrationFrontComplete
        onBack={() =>
          IS_DEMO_MODE ? setView('alien-back-info') : handleDocumentFlowExit()
        }
        onConfirm={() => void handleDocumentComplete('alien-registration-card')}
        showDescription={false}
      />
    );
  }

  if (view === 'enrollment-information') {
    return (
      <EnrollmentCertificateInformation
        onBack={handleDocumentFlowExit}
        onRegister={() => setView('enrollment-camera')}
      />
    );
  }

  if (view === 'enrollment-camera') {
    return (
      <EnrollmentCertificateCamera
        onBack={handleEnrollmentCameraBack}
        onCapture={() => {}}
        onFileUpload={handleEnrollmentUpload}
        isUploading={isEnrollmentUploading}
        errorMessage={enrollmentError}
      />
    );
  }

  if (view === 'enrollment-review' && enrollmentPreview) {
    return (
      <EnrollmentCertificateReview
        preview={
          confirmedEnrollment
            ? { ...enrollmentPreview, ...confirmedEnrollment }
            : enrollmentPreview
        }
        isConfirming={isEnrollmentConfirming}
        errorMessage={enrollmentConfirmError}
        onBack={() => setView('enrollment-camera')}
        onConfirm={handleEnrollmentConfirm}
        onRetry={() => setView('enrollment-camera')}
      />
    );
  }

  if (view === 'enrollment-complete') {
    return (
      <EnrollmentCertificateComplete
        onBack={() => setView('enrollment-review')}
        onConfirm={() => handleDocumentComplete('enrollment-certificate')}
      />
    );
  }

  if (view === 'transcript-information') {
    return (
      <TranscriptInformation
        onBack={handleDocumentFlowExit}
        onRegister={() => resetAcademic('transcript-camera')}
      />
    );
  }

  if (view === 'transcript-camera') {
    return (
      <TranscriptCamera
        onBack={() => resetAcademic('transcript-information')}
        onCapture={() =>
          setDemoRecognition({
            documentKind: 'transcript',
            nextView: 'transcript-review',
          })
        }
        onFileUpload={
          IS_DEMO_MODE
            ? undefined
            : (file) => uploadAcademic('transcript', file)
        }
        isUploading={academicBusy}
        errorMessage={academicError}
      />
    );
  }

  if (view === 'transcript-review') {
    return (
      <TranscriptReview
        onBack={() => resetAcademic('transcript-camera')}
        onConfirm={() =>
          IS_DEMO_MODE
            ? setView('transcript-complete')
            : confirmAcademic('transcript')
        }
        onRetry={() => resetAcademic('transcript-camera')}
        grade={
          IS_DEMO_MODE
            ? undefined
            : String(academicPreview?.extracted?.averageGpa ?? '')
        }
        isConfirming={academicBusy}
        errorMessage={academicError}
      />
    );
  }

  if (view === 'transcript-complete') {
    return (
      <TranscriptComplete
        onBack={() =>
          IS_DEMO_MODE ? setView('transcript-review') : handleDocumentFlowExit()
        }
        onConfirm={() => handleDocumentComplete('transcript')}
      />
    );
  }

  if (view === 'topik-information') {
    return (
      <TopikInformation
        onBack={handleDocumentFlowExit}
        onRegister={() => resetAcademic('topik-camera')}
      />
    );
  }

  if (view === 'topik-camera') {
    return (
      <TopikCamera
        onBack={() => resetAcademic('topik-information')}
        onCapture={() =>
          setDemoRecognition({
            documentKind: 'topik',
            nextView: 'topik-review',
          })
        }
        onFileUpload={
          IS_DEMO_MODE ? undefined : (file) => uploadAcademic('topik', file)
        }
        isUploading={academicBusy}
        errorMessage={academicError}
      />
    );
  }

  if (view === 'topik-review') {
    return (
      <TopikReview
        onBack={() => resetAcademic('topik-camera')}
        onConfirm={() =>
          IS_DEMO_MODE ? setView('topik-complete') : confirmAcademic('topik')
        }
        onRetry={() => resetAcademic('topik-camera')}
        level={
          IS_DEMO_MODE
            ? undefined
            : String(academicPreview?.extracted?.topikLevel ?? '')
        }
        isConfirming={academicBusy}
        errorMessage={academicError}
      />
    );
  }

  if (view === 'topik-complete') {
    return (
      <TopikComplete
        onBack={() =>
          IS_DEMO_MODE ? setView('topik-review') : handleDocumentFlowExit()
        }
        onConfirm={() => handleDocumentComplete('topik-transcript')}
      />
    );
  }

  return (
    <main className="relative mx-auto h-[844px] w-full max-w-[390px] overflow-hidden bg-[#F5F5F5] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#191F28]">
      <div className="h-full overflow-y-auto px-6 pt-[61px] pb-[113px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          aria-label={t('common.back')}
          className="grid size-8 -ml-2 place-items-center border-0 bg-transparent p-0"
          type="button"
          onClick={handleRegistrationBack}
        >
          <img alt="" src={backIcon} />
        </button>
        <h1 className="m-0 mt-[19px] text-[26px] leading-[1.5] font-semibold">
          {t('my.documents.title')}
        </h1>
        <div className="mt-[8px]">
          {serverCompletion ? (
            <p aria-label="서류 등록 완성률">
              서류 등록 완성률 {serverCompletion.completionPercentage}%
            </p>
          ) : null}
          {!IS_DEMO_MODE && registrationDateError && (
            <p role="alert">{t('my.documents.alienTitle')}: {t('studentApiStatus.loadFailed')} <button type="button" className="underline" onClick={() => { setRegistrationDateError(false); setRegistrationDateAttempt((n) => n + 1); }}>{t('studentApiStatus.retry')}</button></p>
          )}
          {!IS_DEMO_MODE && enrollmentLookup.status === 'error' && (
            <p role="alert">{t('my.documents.enrollment')}: {t('studentApiStatus.loadFailed')} <button type="button" className="underline" onClick={() => { setEnrollmentLookup((current) => ({ ...current, status: 'loading' })); setEnrollmentAttempt((n) => n + 1); }}>{t('studentApiStatus.retry')}</button></p>
          )}
          {(['transcript', 'topik'] as const).map((kind) => academicLookupError[kind] && (
            <p role="alert" key={kind}>{t(`my.documents.${kind}`)}: {t('studentApiStatus.loadFailed')} <button type="button" className="underline" onClick={() => { setAcademicLookupError((current) => ({ ...current, [kind]: false })); setAcademicLookupAttempt((n) => n + 1); }}>{t('studentApiStatus.retry')}</button></p>
          ))}
          <DocumentRegistrationList
            basicDocuments={basicDocuments}
            enrollmentDocument={enrollmentLookup.document}
            enrollmentLookupStatus={enrollmentLookup.status}
            onDocumentClick={handleDocumentClick}
          />
        </div>
      </div>
      <StudentBottomNavigation
        activeTab="my"
        bottomOffset={27}
        onTabChange={onTabChange}
      />
    </main>
  );
}
