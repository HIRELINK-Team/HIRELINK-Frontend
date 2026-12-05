import { useEffect, useRef, useState } from 'react';

import { getStudentNationalityLabel } from '../../adapters/studentProfile';
import { getApiErrorResponse } from '../../api/errors';
import type { TemporaryRegistrationDemoResponse } from '../../api/temporaryOnboardingDemo';
import {
  verifySocialRegistrationBack,
  verifySocialRegistrationFront,
  verifySocialStayDocument,
} from '../../api/socialAuth';
import { AlienRegistrationCamera } from '../../components/student/documents/AlienRegistrationCamera';
import { AlienRegistrationInformation } from '../../components/student/documents/AlienRegistrationInformation';
import { DocumentRecognitionLoading } from '../../components/student/documents/DocumentRecognitionLoading';
import { AlienRegistrationBackCamera } from '../../components/student/onboarding/AlienRegistrationBackCamera';
import { AlienRegistrationBackGuide } from '../../components/student/onboarding/AlienRegistrationBackGuide';
import { AlienRegistrationBackInfo } from '../../components/student/onboarding/AlienRegistrationBackInfo';
import { AlienRegistrationBUpload } from '../../components/student/onboarding/AlienRegistrationBUpload';
import { AlienRegistrationBUploadComplete } from '../../components/student/onboarding/AlienRegistrationBUploadComplete';
import { AlienRegistrationFrontComplete } from '../../components/student/onboarding/AlienRegistrationFrontComplete';
import { AlienRegistrationFrontInfo } from '../../components/student/onboarding/AlienRegistrationFrontInfo';
import { AlienRegistrationResidenceComplete } from '../../components/student/onboarding/AlienRegistrationResidenceComplete';
import { AlienRegistrationValidationModal } from '../../components/student/onboarding/AlienRegistrationValidationModal';
import type {
  SocialRegistrationFrontResponse,
  SocialRegistrationVerificationResponse,
} from '../../types/socialRegistration';

type Step =
  | 'guide'
  | 'frontCamera'
  | 'frontInfo'
  | 'backGuide'
  | 'backCamera'
  | 'backInfo'
  | 'invalid'
  | 'expired'
  | 'pdf'
  | 'pdfComplete'
  | 'residenceComplete'
  | 'complete'
  | 'loading';

export default function StudentSocialRegistrationPage({
  onBack,
  onComplete,
  onSessionExpired,
  demoResponse,
}: {
  onBack: () => void;
  onComplete: () => void;
  onSessionExpired: () => void;
  demoResponse?: TemporaryRegistrationDemoResponse;
}) {
  const [step, setStep] = useState<Step>(demoResponse ? 'frontInfo' : 'guide');
  const [front, setFront] = useState<SocialRegistrationFrontResponse | null>(
    demoResponse
      ? {
          name: demoResponse.name,
          nationalityCode: demoResponse.nationalityCode,
          visaCode: demoResponse.visaCode,
          registrationNumber: demoResponse.registrationNumber,
          issueDate: demoResponse.issueDate,
          signupExpiresAt: demoResponse.signupExpiresAt,
        }
      : null,
  );
  const [back, setBack] =
    useState<SocialRegistrationVerificationResponse | null>(
      demoResponse ?? null,
    );
  const isActive = useRef(false);
  const isPending = useRef(false);
  const requestId = useRef(0);
  const [loadingSource, setLoadingSource] = useState<
    'frontCamera' | 'backCamera' | 'pdf'
  >('frontCamera');
  const issueDate = useRef(demoResponse?.issueDate ?? '');

  useEffect(() => {
    isActive.current = true;
    return () => {
      isActive.current = false;
      requestId.current += 1;
    };
  }, []);

  const handleFile = async (file: File, side: 'front' | 'back' | 'pdf') => {
    if (demoResponse || isPending.current) return;
    if (file.size > 5 * 1024 * 1024) {
      window.alert('파일 크기는 5MB 이하여야 해요.');
      return;
    }
    if (
      side === 'pdf'
        ? file.type !== 'application/pdf'
        : !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    ) {
      window.alert(
        side === 'pdf'
          ? 'PDF 파일을 선택해 주세요.'
          : 'JPG, PNG 또는 WEBP 파일을 선택해 주세요.',
      );
      return;
    }
    isPending.current = true;
    const request = ++requestId.current;
    setLoadingSource(
      side === 'front' ? 'frontCamera' : side === 'back' ? 'backCamera' : 'pdf',
    );
    if (side === 'front') {
      setFront(null);
      setBack(null);
    }
    setStep('loading');
    try {
      if (side === 'front') {
        const response = await verifySocialRegistrationFront(file);
        if (!isActive.current || request !== requestId.current) return;
        if (
          !response?.name ||
          !response.nationalityCode ||
          !response.visaCode ||
          !/^[0-9]{6}-[5-8][0-9]{6}$/.test(response.registrationNumber) ||
          !/^\d{4}-\d{2}-\d{2}$/.test(response.issueDate) ||
          Number.isNaN(Date.parse(response.issueDate)) ||
          !response.signupExpiresAt ||
          Number.isNaN(Date.parse(response.signupExpiresAt))
        )
          throw new Error('Invalid front response');
        issueDate.current = response.issueDate;
        setFront(response);
        setStep('frontInfo');
      } else if (side === 'back') {
        const response = await verifySocialRegistrationBack(file);
        if (!isActive.current || request !== requestId.current) return;
        if (
          response?.cardVerified !== true ||
          response.stayDocumentVerified !== false ||
          typeof response.requiresStayDocument !== 'boolean' ||
          !response.stayExpiresOn ||
          Number.isNaN(Date.parse(response.stayExpiresOn)) ||
          !response.signupExpiresAt ||
          Number.isNaN(Date.parse(response.signupExpiresAt)) ||
          !(
            (typeof response.serialNumber === 'string' &&
              /^\d{11}$/.test(response.serialNumber)) ||
            (response.serialNumber === null && issueDate.current < '2011-01-01')
          )
        )
          throw new Error('Invalid registration verification');
        setBack(response);
        setStep('backInfo');
      } else {
        const response = await verifySocialStayDocument(file);
        if (!isActive.current || request !== requestId.current) return;
        if (
          !response.cardVerified ||
          !response.stayDocumentVerified ||
          response.requiresStayDocument !== false ||
          !response.stayExpiresOn ||
          Number.isNaN(Date.parse(response.stayExpiresOn)) ||
          !response.signupExpiresAt ||
          Number.isNaN(Date.parse(response.signupExpiresAt)) ||
          !(
            (typeof response.serialNumber === 'string' &&
              /^\d{11}$/.test(response.serialNumber)) ||
            (response.serialNumber === null && issueDate.current < '2011-01-01')
          )
        )
          throw new Error('Invalid stay document verification');
        setBack(response);
        setStep('pdfComplete');
      }
    } catch (error) {
      if (!isActive.current || request !== requestId.current) return;
      const apiError = getApiErrorResponse(error);
      if (
        [
          'INVALID_SOCIAL_SESSION',
          'SOCIAL_ACCOUNT_ALREADY_REGISTERED',
        ].includes(apiError?.code ?? '')
      ) {
        window.alert(
          apiError?.message ??
            '가입 정보를 확인할 수 없어요. 다시 로그인해 주세요.',
        );
        onSessionExpired();
      } else if (apiError?.code === 'REGISTRATION_FRONT_REQUIRED') {
        setFront(null);
        setBack(null);
        window.alert(apiError.message);
        setStep('frontCamera');
      } else if (apiError?.code === 'REGISTRATION_BACK_REQUIRED') {
        setBack(null);
        window.alert(apiError.message);
        setStep('backCamera');
      } else if (
        side === 'back' &&
        apiError?.code === 'REGISTRATION_NOT_VERIFIED'
      ) {
        setStep('invalid');
      } else {
        window.alert(
          apiError?.message ?? '인증에 실패했어요. 다시 시도해 주세요.',
        );
        setStep(
          side === 'front'
            ? 'frontCamera'
            : side === 'back'
              ? 'backCamera'
              : 'pdf',
        );
      }
    } finally {
      if (request === requestId.current) isPending.current = false;
    }
  };

  const restartFront = () => {
    if (demoResponse) {
      setStep('frontInfo');
      return;
    }
    setFront(null);
    setBack(null);
    setStep('frontCamera');
  };
  const backValues = {
    permissionDate: demoResponse?.permitDate?.replaceAll('-', '.') ?? '-',
    reportDate: demoResponse?.reportDate?.replaceAll('-', '.') ?? '-',
    expirationDate: back?.stayExpiresOn.replaceAll('-', '.') ?? '-',
    serialNumber: back?.serialNumber ?? '-',
  };
  if (step === 'loading')
    return (
      <DocumentRecognitionLoading
        documentKind="registration"
        onBack={() => {
          requestId.current += 1;
          isPending.current = false;
          setStep(loadingSource);
        }}
      />
    );
  if (step === 'guide')
    return (
      <AlienRegistrationInformation
        onBack={onBack}
        onRegister={() => setStep('frontCamera')}
      />
    );
  if (step === 'frontCamera')
    return (
      <AlienRegistrationCamera
        onBack={() => setStep('guide')}
        onCapture={(file) => void handleFile(file, 'front')}
      />
    );
  if (step === 'frontInfo' && front)
    return (
      <AlienRegistrationFrontInfo
        onBack={demoResponse ? onBack : restartFront}
        onRetry={restartFront}
        onConfirm={() => {
          if (demoResponse) setStep('backInfo');
          else {
            setFront(null);
            setStep('backGuide');
          }
        }}
        values={{
          name: front.name,
          nationality: getStudentNationalityLabel(front.nationalityCode),
          residenceQualification: front.visaCode,
          registrationNumber: front.registrationNumber,
          issueDate: front.issueDate,
          expiryDate: '-',
          serialNumber: '-',
        }}
      />
    );
  if (step === 'backGuide')
    return (
      <AlienRegistrationBackGuide
        onBack={restartFront}
        onConfirm={() => setStep('backCamera')}
      />
    );
  if (step === 'backCamera')
    return (
      <AlienRegistrationBackCamera
        onBack={() => setStep('backGuide')}
        onCapture={(file) => void handleFile(file, 'back')}
      />
    );
  if (step === 'backInfo' && back)
    return (
      <AlienRegistrationBackInfo
        values={backValues}
        onBack={restartFront}
        onRetry={restartFront}
        onConfirm={() =>
          setStep(back.requiresStayDocument ? 'expired' : 'complete')
        }
      />
    );
  if (step === 'invalid' || step === 'expired')
    return (
      <>
        <AlienRegistrationBackInfo
          values={backValues}
          onBack={restartFront}
          onRetry={restartFront}
          onConfirm={() => undefined}
        />
        <AlienRegistrationValidationModal
          type={step === 'expired' ? 'expired' : 'invalid'}
          onClose={step === 'expired' ? () => setStep('backInfo') : undefined}
          expirationDate={backValues.expirationDate}
          onRetry={restartFront}
          onUploadPdf={() => {
            if (demoResponse) {
              window.alert(
                '추가 서류 인증이 필요한 상태예요. 약관 화면에서 다시 확인해 주세요.',
              );
              onBack();
              return;
            }
            setStep('pdf');
          }}
        />
      </>
    );
  if (step === 'pdf')
    return (
      <AlienRegistrationBUpload
        onBack={() => setStep('expired')}
        onUpload={(file) => void handleFile(file, 'pdf')}
      />
    );
  if (step === 'pdfComplete')
    return (
      <AlienRegistrationBUploadComplete
        onBack={() => setStep('residenceComplete')}
        onConfirm={() => setStep('residenceComplete')}
      />
    );
  if (step === 'residenceComplete')
    return (
      <AlienRegistrationResidenceComplete
        onBack={() => setStep('pdfComplete')}
        onConfirm={onComplete}
      />
    );
  if (step === 'complete')
    return (
      <AlienRegistrationFrontComplete
        onBack={restartFront}
        onConfirm={onComplete}
      />
    );
  return null;
}
