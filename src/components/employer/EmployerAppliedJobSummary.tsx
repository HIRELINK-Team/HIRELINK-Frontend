import { useLayoutEffect, useRef } from 'react';

const SCROLL_SPEED_PX_PER_SECOND = 24;
const SCROLL_PAUSE_MS = 1_200;
const MIN_SCROLL_TRAVEL_MS = 1_500;

type EmployerAppliedJobSummaryProps = {
  summary: string;
};

export default function EmployerAppliedJobSummary({
  summary,
}: EmployerAppliedJobSummaryProps) {
  const viewportRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const text = textRef.current;
    if (!viewport || !text) return;

    let isActive = true;
    let animation: Animation | undefined;

    const measure = () => {
      if (!isActive) return;
      animation?.cancel();
      animation = undefined;

      const overflowDistance = text.scrollWidth - viewport.clientWidth;
      if (
        viewport.clientWidth <= 0 ||
        overflowDistance <= 0 ||
        typeof text.animate !== 'function'
      )
        return;

      // Use the same measured-distance, paused round trip as StudentHomeGreeting.
      const travelTime = Math.max(
        MIN_SCROLL_TRAVEL_MS,
        (overflowDistance / SCROLL_SPEED_PX_PER_SECOND) * 1_000,
      );
      const duration = 2 * (travelTime + SCROLL_PAUSE_MS);
      const endTransform = `translateX(-${overflowDistance}px)`;
      animation = text.animate(
        [
          { transform: 'translateX(0)', offset: 0 },
          {
            transform: 'translateX(0)',
            offset: SCROLL_PAUSE_MS / duration,
            easing: 'ease-in-out',
          },
          {
            transform: endTransform,
            offset: (SCROLL_PAUSE_MS + travelTime) / duration,
          },
          {
            transform: endTransform,
            offset: (2 * SCROLL_PAUSE_MS + travelTime) / duration,
            easing: 'ease-in-out',
          },
          { transform: 'translateX(0)', offset: 1 },
        ],
        { duration, iterations: Infinity },
      );
    };

    measure();
    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(measure);
    observer?.observe(viewport);
    observer?.observe(text);
    if (!observer) window.addEventListener('resize', measure);
    void document.fonts?.ready.then(measure);

    return () => {
      isActive = false;
      observer?.disconnect();
      if (!observer) window.removeEventListener('resize', measure);
      animation?.cancel();
    };
  }, [summary]);

  return (
    <div className="mt-[7px] flex w-fit max-w-full items-center gap-2 rounded-lg bg-[#e5f8f3] px-3 py-2 text-base leading-5 font-medium">
      <span className="shrink-0 whitespace-nowrap text-[#006e59]">
        지원 공고
      </span>
      <span
        className="min-w-0 overflow-hidden text-[#1d1f20]"
        ref={viewportRef}
        title={summary}
      >
        <span className="block w-max whitespace-nowrap" ref={textRef}>
          {summary}
        </span>
      </span>
    </div>
  );
}
