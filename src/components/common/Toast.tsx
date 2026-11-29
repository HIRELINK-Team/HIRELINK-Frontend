interface ToastProps {
  message: string;
  variant?: 'default' | 'success';
}

function Toast({ message, variant = 'default' }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-9 left-1/2 z-40 -translate-x-1/2 rounded-md px-6 py-2.5 text-center text-sm font-medium shadow-sm ${variant === 'success' ? 'flex items-center gap-2 bg-[#1d1f20] text-white' : 'min-w-[334px] bg-[#d8d8d8] text-[#171719]'}`}
    >
      {variant === 'success' && <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#00b894] text-white">✓</span>}{message}
    </div>
  );
}

export default Toast;
