'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import ProductCard, { type ProductCardProduct } from '@/components/ui/ProductCard';
import { cn } from '@/lib/utils';

interface Props {
  title: string;
  subtitle?: string;
  href?: string;
  hrefLabel?: string;
  products: ProductCardProduct[];
  /** Extra header action, e.g. "Clear". */
  action?: React.ReactNode;
  className?: string;
  /** When the row has fewer than a full line, fill the gap with "see all" and "get a quote" tiles. */
  fillShortRow?: boolean;
}

const FULL_LINE = 6;
const slot =
  'w-[calc((100%-12px)/2)] shrink-0 snap-start sm:w-[calc((100%-24px)/3)] md:w-[calc((100%-36px)/4)] lg:w-[calc((100%-48px)/5)] xl:w-[calc((100%-60px)/6)]';

/** One line of product cards: 4 / 5 / 6 per view with arrows. */
export default function ProductRail({ title, subtitle, href, hrefLabel = 'See all', products, action, className, fillShortRow = false }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const update = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [update, products.length]);

  const scroll = (dir: 1 | -1) => {
    const el = scrollRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: 'smooth' });
  };

  if (products.length === 0) return null;

  const arrow =
    'absolute top-[38%] z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-md transition-colors hover:text-[#003d7a] md:flex';

  return (
    <section className={cn('bg-white px-4 py-5 sm:px-6 lg:px-8', className)}>
      <div className="mx-auto max-w-7xl">
        <div className="mb-3 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-gray-900">{title}</h2>
            {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {action}
            {href && (
              <Link
                href={href}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:border-[#003d7a] hover:text-[#003d7a]"
              >
                {hrefLabel}
              </Link>
            )}
          </div>
        </div>

        <div className="relative">
          {canLeft && (
            <button type="button" onClick={() => scroll(-1)} aria-label={`Scroll ${title} left`} className={cn(arrow, '-left-4')}>
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          <div
            ref={scrollRef}
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {products.map((p) => (
              <div key={p.id} className={slot}>
                <ProductCard product={p} />
              </div>
            ))}
            {fillShortRow && products.length < FULL_LINE && href && (
              <Link
                href={href}
                className={cn(slot, 'flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 text-center transition-colors hover:border-[#003d7a] hover:bg-blue-50')}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#003d7a] shadow-sm">
                  <ArrowRight className="h-5 w-5" />
                </span>
                <span className="text-sm font-semibold text-gray-900">{title.replace(/^Popular in /, 'Browse all ')}</span>
                <span className="text-xs text-gray-500">See the full range</span>
              </Link>
            )}
            {fillShortRow && products.length < FULL_LINE - 1 && (
              <Link
                href="/quote"
                className={cn(slot, 'flex flex-col items-center justify-center gap-3 rounded-xl bg-gradient-to-br from-[#003d7a] to-[#0062c4] p-4 text-center text-white transition-opacity hover:opacity-95')}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15">
                  <FileText className="h-5 w-5" />
                </span>
                <span className="text-sm font-semibold">Need something specific?</span>
                <span className="text-xs text-white/85">We source it and send a written quote</span>
                <span className="rounded-full bg-orange-500 px-3 py-1.5 text-xs font-bold">Get a quote</span>
              </Link>
            )}
          </div>
          {canRight && (
            <button type="button" onClick={() => scroll(1)} aria-label={`Scroll ${title} right`} className={cn(arrow, '-right-4')}>
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
