import { EmployerTermContent } from '../../pages/employer/EmployerTermsPage';

export default function EmployerTermDetailModal({
  termId,
  onClose,
}: {
  termId: string;
  onClose: () => void;
}) {
  return (
    <div role="dialog" aria-modal="true" aria-label="약관 상세" className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-6">
      <div className="flex max-h-[calc(100dvh-48px)] w-full max-w-[720px] flex-col rounded-2xl bg-white p-8 shadow-xl">
        <div className="min-h-0 overflow-y-auto pr-2">
          <EmployerTermContent termId={termId} />
        </div>
        <div className="mt-5 flex justify-end">
          <button type="button" onClick={onClose} className="h-12 w-40 rounded-xl bg-[#e6e8e9] text-base font-medium text-[#55595b] hover:bg-[#dadddf]">확인</button>
        </div>
      </div>
    </div>
  );
}
