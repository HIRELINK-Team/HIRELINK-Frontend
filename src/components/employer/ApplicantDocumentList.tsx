import type { ApplicantDocumentMock } from '../../types/application';
import { isDocumentExpiryWarning } from '../../utils/documentExpiry';
import { useTranslation } from 'react-i18next';

export type ApplicantDocumentListItem = Omit<
  ApplicantDocumentMock,
  'submittedAt' | 'expiresAt'
> & {
  submittedAt?: string | null;
  registeredAt?: string | null;
  expiresAt?: string | null;
  originalAvailable?: boolean;
};

interface ApplicantDocumentListProps {
  documents: ApplicantDocumentListItem[];
  compact?: boolean;
  spacious?: boolean;
  onViewOriginal?: (documentId: string) => void;
  isOriginalLoading?: boolean;
}

function ApplicantDocumentList({
  documents,
  compact = false,
  spacious = false,
  onViewOriginal,
  isOriginalLoading = false,
}: ApplicantDocumentListProps) {
  const { t } = useTranslation();
  return (
    <ul className={compact ? 'space-y-[7px]' : 'space-y-2'}>
      {documents.map((document) => {
        const isRegistered = document.isRegistered !== false;
        const hasExpiryWarning =
          !!document.expiresAt &&
          isDocumentExpiryWarning({
            ...document,
            submittedAt: document.submittedAt ?? '',
            expiresAt: document.expiresAt,
          });

        return (
          <li
            key={document.id}
            className={`flex items-center justify-between rounded-xl border border-[rgba(112,115,124,0.16)] px-[18px] ${
              compact ? 'h-12' : spacious ? 'min-h-[61px] py-2.5' : 'h-[53px]'
            }`}
          >
            <div>
              <p
                className={`text-[15px] leading-5 font-semibold ${isRegistered ? 'text-[#171719]' : 'text-[#70737c]'}`}
              >
                {document.name}
              </p>
              <p className="mt-0.5 text-xs leading-4 font-medium text-[#70737c]">
                {isRegistered
                  ? document.registeredAt
                    ? t('employerStudentDocuments.registeredAt', {
                        date: document.registeredAt,
                      })
                    : document.submittedAt
                      ? t('employerStudentDocuments.submittedAt', {
                          date: document.submittedAt,
                        })
                      : t(
                          'employerStudentDocuments.registrationDateUnavailable',
                        )
                  : t('employerStudentDocuments.notRegistered')}
              </p>
            </div>
            <div className="ml-3 flex shrink-0 items-center gap-3">
              {isRegistered && document.expiresAt && (
                <div className="min-w-[82px]">
                  <p className="text-[10px] leading-3 text-[#70737c]">
                    {t('employerStudentDocuments.expiresOn')}
                  </p>
                  <p
                    className={`mt-0.5 text-[13px] leading-4 font-semibold ${
                      hasExpiryWarning ? 'text-[#e05260]' : 'text-[#171719]'
                    }`}
                  >
                    {document.expiresAt}
                  </p>
                </div>
              )}
              {document.originalAvailable === true &&
                ['enrollment', 'transcript', 'topik'].includes(document.id) &&
                onViewOriginal && (
                  <button
                    type="button"
                    aria-label={t(
                      'employerStudentDocuments.viewOriginalLabel',
                      { name: document.name },
                    )}
                    disabled={isOriginalLoading}
                    onClick={() => onViewOriginal(document.id)}
                    className="rounded-md text-xs font-medium text-[#007a63] underline-offset-2 hover:underline disabled:cursor-wait disabled:opacity-50"
                  >
                    {t('employerStudentDocuments.viewOriginal')}
                  </button>
                )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default ApplicantDocumentList;
