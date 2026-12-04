import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

const NAME_SCROLL_SPEED_PX_PER_SECOND = 24;
const NAME_SCROLL_PAUSE_MS = 1_200;
const MIN_NAME_SCROLL_TRAVEL_MS = 1_500;

type StudentHomeGreetingProps = {
  name: string;
};

export function StudentHomeGreeting({ name }: StudentHomeGreetingProps) {
  const { t } = useTranslation();
  const prefix = t('home.greetingPrefix');
  const suffix = t('home.greetingSuffix');
  const containerRef = useRef<HTMLSpanElement>(null);
  const prefixRef = useRef<HTMLSpanElement>(null);
  const nameViewportRef = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const suffixRef = useRef<HTMLSpanElement>(null);
  const [overflowPx, setOverflowPx] = useState(0);
  const isOverflowing = overflowPx > 0;

  useLayoutEffect(() => {
    const container = containerRef.current;
    const prefixElement = prefixRef.current;
    const nameViewport = nameViewportRef.current;
    const nameElement = nameRef.current;
    const suffixElement = suffixRef.current;
    if (
      !container ||
      !prefixElement ||
      !nameViewport ||
      !nameElement ||
      !suffixElement
    )
      return;
    let isActive = true;

    const measure = () => {
      if (!isActive) return;
      const containerWidth = container.clientWidth;
      // Constrain the inline (short-name) layout too, before measuring its viewport.
      const availableWidth = Math.max(
        0,
        containerWidth -
          prefixElement.getBoundingClientRect().width -
          suffixElement.getBoundingClientRect().width,
      );
      nameViewport.style.maxWidth = `${availableWidth}px`;
      const nextOverflow =
        containerWidth > 0
          ? Math.max(0, nameElement.scrollWidth - nameViewport.clientWidth)
          : 0;
      setOverflowPx((current) =>
        current === nextOverflow ? current : nextOverflow,
      );
    };

    measure();
    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(measure);
    for (const element of [
      container,
      prefixElement,
      nameViewport,
      nameElement,
      suffixElement,
    ]) {
      observer?.observe(element);
    }
    if (!observer) window.addEventListener('resize', measure);
    // Recheck after a webfont replaces the fallback font, too.
    void document.fonts?.ready.then(measure);

    return () => {
      isActive = false;
      observer?.disconnect();
      if (!observer) window.removeEventListener('resize', measure);
    };
  }, [name, prefix, suffix]);

  useEffect(() => {
    const nameElement = nameRef.current;
    if (
      !nameElement ||
      overflowPx <= 0 ||
      typeof nameElement.animate !== 'function'
    )
      return;
    const travelTime = Math.max(
      MIN_NAME_SCROLL_TRAVEL_MS,
      (overflowPx / NAME_SCROLL_SPEED_PX_PER_SECOND) * 1_000,
    );
    const duration = 2 * (travelTime + NAME_SCROLL_PAUSE_MS);
    const endTransform = `translateX(-${overflowPx}px)`;
    const animation = nameElement.animate(
      [
        { transform: 'translateX(0)', offset: 0 },
        {
          transform: 'translateX(0)',
          offset: NAME_SCROLL_PAUSE_MS / duration,
          easing: 'ease-in-out',
        },
        {
          transform: endTransform,
          offset: (NAME_SCROLL_PAUSE_MS + travelTime) / duration,
        },
        {
          transform: endTransform,
          offset: (2 * NAME_SCROLL_PAUSE_MS + travelTime) / duration,
          easing: 'ease-in-out',
        },
        { transform: 'translateX(0)', offset: 1 },
      ],
      { duration, iterations: Infinity },
    );
    return () => {
      animation.cancel();
    };
  }, [name, prefix, suffix, overflowPx]);

  return (
    <span
      ref={containerRef}
      className={`max-w-full whitespace-nowrap ${isOverflowing ? 'flex items-baseline' : 'block'}`}
      title={`${prefix}${name}${suffix}`}
    >
      <span ref={prefixRef} className="inline-block shrink-0 whitespace-pre">
        {prefix}
      </span>
      <span
        ref={nameViewportRef}
        className={
          isOverflowing ? 'min-w-0 flex-1 overflow-hidden' : 'inline-block'
        }
      >
        <span ref={nameRef} className="inline-block w-max text-[#009376]">
          {name}
        </span>
      </span>
      <span ref={suffixRef} className="inline-block shrink-0 whitespace-pre">
        {suffix}
      </span>
    </span>
  );
}
