function AgreementCheckbox({ checked, onChange, ariaLabel }: { checked: boolean; onChange: (checked: boolean) => void; ariaLabel?: string }) {
  return <span className="relative flex size-5 shrink-0 items-center justify-center">
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} aria-label={ariaLabel} className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0" />
    <span className="pointer-events-none absolute inset-0 rounded-[5px] border border-[#c7cbd1] bg-white transition-colors peer-checked:border-[#00b894] peer-checked:bg-[#00b894] peer-focus-visible:ring-2 peer-focus-visible:ring-[#00b894]/20" />
    <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute hidden size-3.5 text-white peer-checked:block" fill="none"><path d="m3.25 8.25 3 3 6.5-6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </span>;
}

export default AgreementCheckbox;
