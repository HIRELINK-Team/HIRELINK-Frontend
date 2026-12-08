import { useTranslation } from 'react-i18next';
import listBadge from '../../assets/employer/student-document-badge.svg';
import detailBadge from '../../assets/employer/student-document-badge-detail.svg';

type EmployerStudentNameProps = {
  name: string;
  hasTemporaryBadge: boolean;
  as?: 'span' | 'strong' | 'h2';
  size?: 'list' | 'detail';
  centered?: boolean;
  className?: string;
};

export default function EmployerStudentName({
  name,
  hasTemporaryBadge,
  as: Tag = 'span',
  size = 'list',
  centered = false,
  className = '',
}: EmployerStudentNameProps) {
  const { t } = useTranslation();

  return (
    <Tag
      className={`flex min-w-0 items-center gap-1 ${centered ? 'justify-center' : ''} ${className}`}
    >
      <span className="truncate" title={name}>
        {name}
      </span>
      {hasTemporaryBadge && (
        <span
          role="img"
          aria-label={t('employerTemporaryBadge.documentsRegistered')}
          className={`relative shrink-0 ${size === 'detail' ? 'h-7 w-[29.398px]' : 'h-[22.858px] w-6'}`}
        >
          <img
            src={size === 'detail' ? detailBadge : listBadge}
            alt=""
            // Keep the Figma SVG's native dimensions, including its glow padding.
            className="pointer-events-none absolute -top-[13.571px] -left-[13.575px] max-w-none"
          />
        </span>
      )}
    </Tag>
  );
}
