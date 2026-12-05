import type { ApplicantDocumentMock } from '../../types/application';
import { isDocumentExpiryWarning } from '../../utils/documentExpiry';
import { useTranslation } from 'react-i18next';
import documentChevron from '../../assets/employer/hired-document-chevron-right.svg';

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
  grid?: boolean;
  onViewOriginal?: (documentId: string) => void;
  isOriginalLoading?: boolean;
}

function ApplicantDocumentList({
  documents,
  compact = false,
  spacious = false,
  grid = false,
  onViewOriginal,
  isOriginalLoading = false,
}: ApplicantDocumentListProps) {
  const { t } = useTranslation();
  return (
    <ul
      className={
        grid
          ? 'grid gap-x-4 gap-y-2 md:grid-cols-2'
          : compact
            ? 'space-y-[7px]'
            : 'space-y-2'
      }
    >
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
            className={`flex min-w-0 items-center justify-between rounded-xl border ${
              grid
                ? 'min-h-[58px] border-[#e5e8eb] py-2.5 pr-4 pl-[22px]'
                : `border-[rgba(112,115,124,0.16)] px-[18px] ${compact ? 'h-12' : spacious ? 'min-h-[61px] py-2.5' : 'h-[53px]'}`
            }`}
          >
            <div>
              <p
                className={`${grid ? 'text-base leading-5 font-medium' : 'text-[15px] leading-5 font-semibold'} ${isRegistered ? 'text-[#171719]' : 'text-[#70737c]'}`}
              >
                {document.name}
              </p>
              <p
                className={`${grid ? 'mt-px leading-[15px]' : 'mt-0.5 leading-4'} text-xs font-medium text-[#70737c]`}
              >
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
                <div className="flex min-w-[82px] flex-col items-center text-center">
                  <p
                    className={`${grid ? 'text-xs leading-[15px]' : 'text-[10px] leading-3'} text-[#70737c]`}
                  >
                    {t('employerStudentDocuments.expiresOn')}
                  </p>
                  <p
                    className={`mt-0.5 ${grid ? 'text-sm leading-[17.5px] font-medium' : 'text-[13px] leading-4 font-semibold'} ${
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
                    className={`${grid ? 'flex size-6 items-center justify-center' : 'text-xs font-medium text-[#007a63] underline-offset-2 hover:underline'} rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00b894] disabled:cursor-wait disabled:opacity-50`}
                  >
                    {grid ? (
                      <img src={documentChevron} alt="" />
                    ) : (
                      t('employerStudentDocuments.viewOriginal')
                    )}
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
