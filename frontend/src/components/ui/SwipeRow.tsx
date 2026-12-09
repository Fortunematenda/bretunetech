'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Lightweight swipeable row (native scroll-snap, no extra library).
 * Swipe on phones; arrow buttons appear on larger screens when there is more to see.
 * Give each child a width, e.g. "w-[70%] sm:w-[45%] lg:w-[calc(25%-18px)]".
 */
export default function SwipeRow({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener('scroll', update, { passive: true });
    const raf = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, [update]);

  const scrollBy = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: 'smooth' });
  };

  const arrow =
    'absolute top-1/2 z-10 hidden -translate-y-1/2 rounded-full border border-slate-200 bg-white/95 p-2 text-slate-700 shadow-md transition hover:bg-white hover:text-[#003d7a] md:grid place-items-center';

  return (
    <div className="relative">
      {canPrev && (
        <button type="button" aria-label={`Scroll ${label} left`} onClick={() => scrollBy(-1)} className={`${arrow} -left-3`}>
          <ChevronLeft className="size-5" />
        </button>
      )}
      <div
        ref={ref}
        role="region"
        aria-label={label}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 sm:gap-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      {canNext && (
        <button type="button" aria-label={`Scroll ${label} right`} onClick={() => scrollBy(1)} className={`${arrow} -right-3`}>
          <ChevronRight className="size-5" />
        </button>
      )}
    </div>
  );
}
