import { useEffect, useId, useRef, useState } from 'react';

type CalendarYearSelectProps = {
  locale: 'ko' | 'en';
  maxYear: number;
  onYearChange: (year: number) => void;
  year: number;
};

const FIRST_YEAR = 1900;

export function CalendarYearSelect({
  locale,
  maxYear,
  onYearChange,
  year,
}: CalendarYearSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const popoverId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const selectedYearRef = useRef<HTMLButtonElement>(null);
  // Keep an already displayed older year reachable without changing date validation.
  const firstYear = Math.min(FIRST_YEAR, year);
  const years = Array.from(
    { length: Math.max(0, maxYear - firstYear + 1) },
    (_, index) => firstYear + index,
  );

  useEffect(() => {
    if (!isOpen) return;

    const list = listRef.current;
    const selectedYear = selectedYearRef.current;
    if (list && selectedYear) {
      list.scrollTop = Math.max(
        0,
        selectedYear.offsetTop -
          (list.clientHeight - selectedYear.offsetHeight) / 2,
      );
      selectedYear.focus({ preventScroll: true });
    }

    const handleOutsidePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      buttonRef.current?.focus({ preventScroll: true });
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, year]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        aria-controls={isOpen ? popoverId : undefined}
        aria-expanded={isOpen}
        aria-label={
          locale === 'en' ? `Select year, ${year}` : `${year}년, 연도 선택`
        }
        className="cursor-pointer rounded border-0 bg-transparent p-0 text-inherit focus-visible:outline-2 focus-visible:outline-[#009376]"
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((current) => !current)}
      >
        {locale === 'en' ? year : `${year}년`}
      </button>
      {isOpen ? (
        <div
          aria-label={locale === 'en' ? 'Select year' : '연도 선택'}
          className="absolute top-full left-0 z-20 mt-1 h-[216px] w-[112px] overflow-y-auto overscroll-contain rounded-[10px] border border-[#E5E8EB] bg-white p-1 shadow-lg"
          id={popoverId}
          ref={listRef}
          role="group"
        >
          {years.map((optionYear) => {
            const isSelected = optionYear === year;
            return (
              <button
                aria-pressed={isSelected}
                className={`flex h-[34px] w-full shrink-0 items-center gap-1 rounded-[6px] border-0 px-2 text-[16px] leading-[1.5] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#009376] ${
                  isSelected
                    ? 'bg-[#E5F8F3] font-semibold text-[#009376]'
                    : 'bg-white text-[#6B7684] hover:bg-[#F2F4F6]'
                }`}
                key={optionYear}
                ref={isSelected ? selectedYearRef : undefined}
                type="button"
                onClick={() => {
                  onYearChange(optionYear);
                  setIsOpen(false);
                  buttonRef.current?.focus({ preventScroll: true });
                }}
              >
                <span aria-hidden="true" className="w-4">
                  {isSelected ? '✓' : ''}
                </span>
                {optionYear}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
