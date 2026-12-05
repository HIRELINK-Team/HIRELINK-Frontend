import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import ConfirmModal from '../common/ConfirmModal';
import ApplicantDocumentList from './ApplicantDocumentList';
import {
  getEmployerStudentDocuments,
  getEmployerStudentDocument,
  type EmployerStudentDocumentKind,
} from '../../api/employerStudentDocuments';
import { getApiErrorResponse, getApiErrorStatus } from '../../api/errors';
import type { EmployerStudentDocumentsResponse } from '../../types/employerStudentDocuments';

type DocumentsState =
  | { status: 'loading' }
  | { status: 'success'; data: EmployerStudentDocumentsResponse }
  | { status: 'error'; message: string };

type OriginalState = {
  kind: EmployerStudentDocumentKind;
} & (
  | { status: 'loading' }
  | { status: 'success'; url: string; mimeType: string }
  | { status: 'error'; message: string }
);

function formatRegistrationDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value;
  return `${part('year')}.${part('month')}.${part('day')}`;
}

export default function EmployerHiredStudentDocuments({
  matchId,
}: {
  matchId: number;
}) {
  const { t } = useTranslation();
  const [documentsState, setDocumentsState] = useState<DocumentsState>({
    status: 'loading',
  });
  const [attempt, setAttempt] = useState(0);
  const statusRequestRef = useRef<{
    matchId: number;
    promise: Promise<EmployerStudentDocumentsResponse>;
  } | null>(null);
  const [original, setOriginal] = useState<OriginalState | null>(null);
  const originalRequestRef = useRef({
    id: 0,
    inFlight: false,
    url: null as string | null,
  });

  useEffect(() => {
    let active = true;
    if (
      !statusRequestRef.current ||
      statusRequestRef.current.matchId !== matchId
    ) {
      statusRequestRef.current = {
        matchId,
        promise: getEmployerStudentDocuments(matchId),
      };
    }
    void statusRequestRef.current.promise
      .then((data) => {
        if (active) {
          setDocumentsState({ status: 'success', data });
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        const status = getApiErrorStatus(error);
        const apiError = getApiErrorResponse(error);
        const key =
          status === 400
            ? 'invalidMatch'
            : status === 401
              ? 'unauthorized'
              : status === 403
                ? 'forbidden'
                : status === 404
                  ? 'matchNotFound'
                  : null;
        setDocumentsState({
          status: 'error',
          message: key
            ? t(`employerStudentDocuments.errors.${key}`)
            : (apiError?.message ??
              t('employerStudentDocuments.errors.statusFailed')),
        });
      });
    return () => {
      active = false;
    };
  }, [matchId, attempt, t]);

  useEffect(() => {
    const request = originalRequestRef.current;
    return () => {
      request.id += 1;
      request.inFlight = false;
      if (request.url) URL.revokeObjectURL(request.url);
      request.url = null;
    };
  }, [matchId]);

  const handleCloseOriginal = () => {
    const request = originalRequestRef.current;
    request.id += 1;
    request.inFlight = false;
    if (request.url) URL.revokeObjectURL(request.url);
    request.url = null;
    setOriginal(null);
  };

  const handleOpenOriginal = async (documentId: string) => {
    if (
      originalRequestRef.current.inFlight ||
      documentsState.status !== 'success'
    )
      return;
    const document = documentsState.data.documents.find(
      (item) => item.kind === documentId,
    );
    if (!document?.originalAvailable || document.kind === 'registration')
      return;
    const kind = document.kind;
    handleCloseOriginal();
    const request = ++originalRequestRef.current.id;
    originalRequestRef.current.inFlight = true;
    setOriginal({ kind, status: 'loading' });
    try {
      const file = await getEmployerStudentDocument(matchId, kind);
      if (originalRequestRef.current.id !== request) return;
      const url = URL.createObjectURL(file);
      originalRequestRef.current.url = url;
      setOriginal({ kind, status: 'success', url, mimeType: file.type });
    } catch (error: unknown) {
      if (originalRequestRef.current.id !== request) return;
      const status = getApiErrorStatus(error);
      const apiError = getApiErrorResponse(error);
      const key =
        status === 401
          ? 'unauthorized'
          : status === 403
            ? 'forbidden'
            : apiError?.code === 'EMPLOYMENT_MATCH_NOT_FOUND'
              ? 'matchNotFound'
              : status === 404
                ? 'originalNotFound'
                : status === 502
                  ? 'originalUnavailable'
                  : null;
      setOriginal({
        kind,
        status: 'error',
        message: key
          ? t(`employerStudentDocuments.errors.${key}`)
          : (apiError?.message ??
            t('employerStudentDocuments.errors.originalFailed')),
      });
    } finally {
      if (originalRequestRef.current.id === request)
        originalRequestRef.current.inFlight = false;
    }
  };

  const handleViewerError = (kind: EmployerStudentDocumentKind) => {
    if (originalRequestRef.current.url)
      URL.revokeObjectURL(originalRequestRef.current.url);
    originalRequestRef.current.url = null;
    setOriginal({
      kind,
      status: 'error',
      message: t('employerStudentDocuments.errors.originalFailed'),
    });
  };

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg leading-[1.25] font-medium text-[#1d1f20]">
          {t('employerStudentDocuments.title')}
        </h3>
        {documentsState.status === 'success' && (
          <span className="text-sm text-[#70737c]">
            {t('employerStudentDocuments.count', {
              total: documentsState.data.totalCount,
              registered: documentsState.data.registeredCount,
            })}
          </span>
        )}
      </div>
      <div className="mt-4 min-h-[156px] min-w-0 rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-5 py-[15px] shadow-[0_2px_8px_-2px_rgba(23,23,25,0.1),0_1px_2px_rgba(23,23,25,0.06)]">
        {documentsState.status === 'loading' && (
          <p role="status" className="text-sm text-[#70737c]">
            {t('employerStudentDocuments.loading')}
          </p>
        )}
        {documentsState.status === 'error' && (
          <div className="space-y-3 text-sm text-[#70737c]">
            <p role="alert">{documentsState.message}</p>
            <button
              type="button"
              className="text-[#007a63] underline"
              onClick={() => {
                statusRequestRef.current = null;
                setDocumentsState({ status: 'loading' });
                setAttempt((current) => current + 1);
              }}
            >
              {t('employerStudentDocuments.retry')}
            </button>
          </div>
        )}
        {documentsState.status === 'success' && (
          <ApplicantDocumentList
            grid
            documents={documentsState.data.documents.map((document) => ({
              id: document.kind,
              name: t(`employerStudentDocuments.kinds.${document.kind}`),
              isRegistered: document.registered,
              registeredAt: formatRegistrationDate(document.registeredAt),
              expiresAt: document.expiresOn?.replaceAll('-', '.') ?? null,
              originalAvailable:
                document.kind !== 'registration' && document.originalAvailable,
            }))}
            onViewOriginal={(kind) => void handleOpenOriginal(kind)}
            isOriginalLoading={original?.status === 'loading'}
          />
        )}
      </div>
      {original && (
        <ConfirmModal
          title={t('employerStudentDocuments.originalTitle')}
          confirmLabel={t(
            original.status === 'error'
              ? 'employerStudentDocuments.retry'
              : 'employerStudentDocuments.close',
          )}
          cancelLabel={
            original.status === 'error'
              ? t('employerStudentDocuments.close')
              : undefined
          }
          onCancel={handleCloseOriginal}
          onConfirm={() => {
            if (original.status === 'error')
              void handleOpenOriginal(original.kind);
            else handleCloseOriginal();
          }}
        >
          <div className="mt-3 max-h-[60vh] space-y-4 overflow-y-auto">
            <h3 className="text-base font-medium">
              {t(`employerStudentDocuments.kinds.${original.kind}`)}
            </h3>
            {original.status === 'loading' && (
              <p role="status" className="text-base text-[#70737c]">
                {t('employerStudentDocuments.originalLoading')}
              </p>
            )}
            {original.status === 'error' && (
              <p role="alert" className="text-sm text-[#70737c]">
                {original.message}
              </p>
            )}
            {original.status === 'success' &&
              (original.mimeType === 'application/pdf' ? (
                <iframe
                  title={t(`employerStudentDocuments.kinds.${original.kind}`)}
                  src={original.url}
                  className="h-[400px] w-full border-0"
                  onError={() => handleViewerError(original.kind)}
                />
              ) : (
                <img
                  alt={t(`employerStudentDocuments.kinds.${original.kind}`)}
                  src={original.url}
                  className="h-auto w-full"
                  onError={() => handleViewerError(original.kind)}
                />
              ))}
          </div>
        </ConfirmModal>
      )}
    </>
  );
}
