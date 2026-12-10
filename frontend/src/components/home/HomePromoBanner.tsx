'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchActiveAds } from '@/lib/ads-cache';
import { cn } from '@/lib/utils';

type Banner = { id: string; title: string; href: string; imageUrl: string };
const CACHE_KEY = 'bretunetech-home-banners';

function readCache(): Banner[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Wide promo banner carousel (Admin → Ads, position "Home page banner").
 * Shows `fallback` (the classic hero) until banners exist.
 */
export default function HomePromoBanner({ fallback }: { fallback: React.ReactNode }) {
  const [banners, setBanners] = useState<Banner[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const cached = readCache();
    if (cached.length) setBanners(cached);
    let cancelled = false;
    fetchActiveAds().then((ads) => {
      if (cancelled) return;
      const list: Banner[] = (ads || [])
        .filter((a: any) => a?.type === 'home-banner' && a?.imageUrl)
        .sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .slice(0, 6)
        .map((a: any) => ({ id: a.id, title: a.title, href: a.href || '/products', imageUrl: a.imageUrl }));
      setBanners(list);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(list));
      } catch {
        /* ignore */
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const count = banners?.length ?? 0;
  const go = useCallback((n: number) => setIdx((n + count) % Math.max(count, 1)), [count]);

  useEffect(() => {
    if (count < 2 || paused) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % count), 6000);
    return () => clearInterval(t);
  }, [count, paused]);

  if (!banners || banners.length === 0) return <>{fallback}</>;

  const current = banners[Math.min(idx, banners.length - 1)];

  return (
    <section className="bg-white px-4 pt-4 pb-2 sm:px-6 lg:px-8">
      <div
        className="group relative mx-auto max-w-7xl overflow-hidden rounded-xl bg-gray-100"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <Link href={current.href} className="block aspect-[4/1] w-full" aria-label={current.title}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={current.id} src={current.imageUrl} alt={current.title} className="h-full w-full object-cover" />
        </Link>
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(idx - 1)}
              aria-label="Previous banner"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-700 opacity-0 shadow-md transition-opacity group-hover:opacity-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => go(idx + 1)}
              aria-label="Next banner"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-700 opacity-0 shadow-md transition-opacity group-hover:opacity-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Show banner ${i + 1}`}
                  className={cn('h-1.5 rounded-full transition-all', i === idx ? 'w-6 bg-white' : 'w-1.5 bg-white/60')}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
