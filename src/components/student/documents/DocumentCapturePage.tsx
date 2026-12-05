import backIcon from '../../../assets/icons/student/documents/alien-registration/camera-back.svg';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DocumentCaptureActions } from './DocumentCaptureActions';
import {
  DocumentRecognitionLoading,
  type DocumentRecognitionKind,
} from './DocumentRecognitionLoading';

type DocumentCapturePageProps = {
  documentKind: Exclude<DocumentRecognitionKind, 'registration'>;
  cornersIcon: string;
  fileIcon: string;
  scanIcon: string;
  onBack: () => void;
  onCapture: () => void;
  onFileUpload?: (file: File) => void;
  captureFile?: boolean;
  isUploading?: boolean;
  errorMessage?: string | null;
};

export function DocumentCapturePage(props: DocumentCapturePageProps) {
  const { i18n } = useTranslation();
  if (props.isUploading) {
    return (
      <DocumentRecognitionLoading
        documentKind={props.documentKind}
        onBack={props.documentKind === 'enrollment' ? props.onBack : undefined}
      />
    );
  }
  return (
    <DocumentCaptureSession
      key={`${props.captureFile ?? false}:${i18n.resolvedLanguage}`}
      {...props}
    />
  );
}

function DocumentCaptureSession({
  cornersIcon,
  fileIcon,
  scanIcon,
  onBack,
  onCapture,
  onFileUpload,
  captureFile = false,
  isUploading = false,
  errorMessage,
}: DocumentCapturePageProps) {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const activeRef = useRef(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [isCapturing, setIsCapturing] = useState(false);

  useEffect(() => {
    if (!captureFile) return;
    let stream: MediaStream | null = null;
    let active = true;
    activeRef.current = true;
    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(t('my.documents.cameraError'));
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (error) {
        if (!active) return;
        setCameraError(
          error instanceof DOMException &&
            (error.name === 'NotAllowedError' || error.name === 'SecurityError')
            ? t('my.documents.cameraDenied')
            : t('my.documents.cameraAccessError'),
        );
      }
    };

    void startCamera();
    return () => {
      active = false;
      activeRef.current = false;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [captureFile, t]);

  const handleTakePhoto = () => {
    if (!captureFile) {
      onCapture();
      return;
    }
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight || isCapturing)
      return;
    const canvas = document.createElement('canvas');
    const targetRatio = 227 / 290;
    const videoRatio = video.videoWidth / video.videoHeight;
    const width =
      videoRatio > targetRatio
        ? video.videoHeight * targetRatio
        : video.videoWidth;
    const height =
      videoRatio > targetRatio
        ? video.videoHeight
        : video.videoWidth / targetRatio;
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
    const context = canvas.getContext('2d');
    if (!context) {
      setCameraError(t('my.documents.captureError'));
      return;
    }
    context.drawImage(
      video,
      (video.videoWidth - width) / 2,
      (video.videoHeight - height) / 2,
      width,
      height,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    setIsCapturing(true);
    canvas.toBlob(
      (blob) => {
        if (!activeRef.current) return;
        setIsCapturing(false);
        if (!blob) {
          setCameraError(t('my.documents.captureError'));
          return;
        }
        onFileUpload?.(
          new File([blob], 'enrollment-certificate.jpg', {
            type: 'image/jpeg',
          }),
        );
      },
      'image/jpeg',
      0.92,
    );
  };

  return (
    <main className="mx-auto h-[min(844px,100dvh)] w-full max-w-[390px] overflow-hidden bg-[#3F3F3F] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#F5F5F5]">
      <div className="flex h-full min-h-0 flex-col px-6 pt-[clamp(8px,7.23dvh,61px)] pb-[clamp(8px,11dvh,93px)]">
        <button
          aria-label={t('common.back')}
          className="-ml-2 grid size-8 shrink-0 place-items-center border-0 bg-transparent p-0"
          type="button"
          onClick={onBack}
        >
          <img alt="" src={backIcon} />
        </button>
        <p className="m-0 mt-[clamp(4px,2.25dvh,19px)] shrink-0 text-center text-[15px] leading-[1.4]">
          {t('my.documents.capturePrompt')
            .split('\n')
            .map((line, index) => (
              <span key={line}>
                {index > 0 && <br />}
                {line}
              </span>
            ))}
        </p>
        <div className="relative mx-auto mt-[clamp(8px,5.25dvh,44px)] aspect-[227/290] min-h-0 max-h-[290px] w-auto max-w-full flex-1 overflow-hidden rounded-[10px] border border-[#F5F5F5]">
          {captureFile && (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              onCanPlay={() => setCameraReady(true)}
              className="h-full w-full object-cover"
            />
          )}
          {cameraError && (
            <p
              role="alert"
              className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm"
            >
              {cameraError}
            </p>
          )}
        </div>
        <section
          aria-label={t('my.captureGuide')}
          className="mt-[clamp(8px,5.7dvh,48px)] grid shrink-0 grid-cols-3"
        >
          <div className="flex flex-col items-center">
            <img alt="" className="h-10 w-10" src={cornersIcon} />
            <p className="m-0 mt-[22px] text-center text-[15px] leading-[1.5] text-[#F5F5F5]/50">
              {t('my.documents.corners')
                .split('\n')
                .map((line, index) => (
                  <span key={line}>
                    {index > 0 && <br />}
                    {line}
                  </span>
                ))}
            </p>
          </div>
          <div className="flex flex-col items-center">
            <img alt="" className="h-[46px] w-[46px]" src={scanIcon} />
            <p className="m-0 mt-[16px] text-center text-[15px] leading-[1.5] text-[#F5F5F5]/50">
              {t('my.documents.clearText')
                .split('\n')
                .map((line, index) => (
                  <span key={line}>
                    {index > 0 && <br />}
                    {line}
                  </span>
                ))}
            </p>
          </div>
          <div className="flex flex-col items-center">
            <img alt="" className="h-[47px] w-[47px]" src={fileIcon} />
            <p className="m-0 mt-[15px] text-center text-[15px] leading-[1.5] text-[#939393]">
              PDF, JPG, PNG
              <br />
              {t('my.documents.canRegister')}
            </p>
          </div>
        </section>
        {errorMessage && (
          <p
            role="alert"
            className="m-0 mt-1 shrink-0 text-center text-sm text-[#FFB4B4]"
          >
            {errorMessage}
          </p>
        )}
        <DocumentCaptureActions
          accept={
            captureFile
              ? 'application/pdf,image/jpeg,image/png'
              : 'application/pdf,image/*'
          }
          isFileUploadDisabled={isUploading}
          isTakePhotoDisabled={
            isUploading ||
            (captureFile &&
              (!cameraReady || isCapturing || Boolean(cameraError)))
          }
          className="mt-[clamp(8px,4dvh,34px)] shrink-0"
          onFileUpload={onFileUpload ?? onCapture}
          onTakePhoto={handleTakePhoto}
        />
      </div>
    </main>
  );
}
