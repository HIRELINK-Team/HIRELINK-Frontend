import { useTranslation } from 'react-i18next';

export function StudentApiLoadState({
  loading,
  onRetry,
}: {
  loading?: boolean;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      role={loading ? 'status' : 'alert'}
      className="mx-auto w-full max-w-[390px] bg-[#F5F5F5] p-5 text-center text-sm"
    >
      {t(loading ? 'studentApiStatus.loading' : 'studentApiStatus.loadFailed')}
      {!loading && onRetry && (
        <button type="button" className="ml-2 underline" onClick={onRetry}>
          {t('studentApiStatus.retry')}
        </button>
      )}
    </div>
  );
}
