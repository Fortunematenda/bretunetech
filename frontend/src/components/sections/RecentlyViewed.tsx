'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';
import {
  readRecentlyViewed,
  recentlyViewedKey,
  resolveLiveRecentlyViewed,
  type StoredRecentProduct,
} from '@/lib/recently-viewed';

const RecentlyViewed = () => {
  const { user } = useAuthStore();
  const [products, setProducts] = useState<StoredRecentProduct[]>([]);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    // Instant paint from localStorage, then prune dead/draft slugs without blocking.
    setProducts(readRecentlyViewed(user?.id).slice(0, 10));
    resolveLiveRecentlyViewed(user?.id).then(({ stored }) => {
      if (!cancelled) setProducts(stored.slice(0, 10));
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const getVisibleCount = () => {
    if (typeof window === 'undefined') return 5;
    if (window.innerWidth < 640) return 1;
    if (window.innerWidth < 768) return 2;
    if (window.innerWidth < 1024) return 3;
    if (window.innerWidth < 1280) return 4;
    return 5;
  };

  const scroll = (dir: 'left' | 'right') => {
    if (scrollRef.current) {
      const slotWidth = scrollRef.current.offsetWidth / getVisibleCount();
      scrollRef.current.scrollBy({ left: dir === 'left' ? -slotWidth : slotWidth, behavior: 'smooth' });
    }
  };

  const clearHistory = () => {
    localStorage.removeItem(recentlyViewedKey(user?.id));
    setProducts([]);
  };

  if (products.length === 0) {
    return null;
  }

  const count = products.length;
  const arrowsDisplay = count > 5 ? 'flex' : count > 4 ? 'flex lg:hidden' : count > 3 ? 'flex md:hidden' : count > 2 ? 'flex sm:hidden' : 'hidden';

  return (
    <section className="py-4 px-4 sm:px-6 lg:px-8 bg-blue-50/50 border-b border-blue-100">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#003d7a]" />
            <h2 className="text-base font-bold text-[#003d7a]">Pick up where you left off</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearHistory}
              className="text-xs text-gray-500 hover:text-gray-700 transition-colors"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => scroll('left')}
              aria-label="Scroll recently viewed left"
              className={`${arrowsDisplay} w-7 h-7 items-center justify-center border border-gray-300 bg-white rounded-full text-gray-500 hover:text-[#003d7a] hover:border-[#003d7a] transition-colors`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              aria-label="Scroll recently viewed right"
              className={`${arrowsDisplay} w-7 h-7 items-center justify-center border border-gray-300 bg-white rounded-full text-gray-500 hover:text-[#003d7a] hover:border-[#003d7a] transition-colors`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory"
          style={{ scrollbarWidth: 'none' }}
        >
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              className="flex-shrink-0 w-[calc((100%-24px)/2.2)] sm:w-[calc((100%-36px)/3.2)] md:w-[calc((100%-48px)/4.2)] lg:w-[calc((100%-60px)/5.2)] xl:w-[calc((100%-72px)/6)] snap-start bg-white rounded-lg border border-gray-200 p-2.5 hover:border-[#003d7a]/40 hover:shadow-sm transition-all"
            >
              <div className="aspect-square bg-gray-50 rounded-md mb-2 overflow-hidden flex items-center justify-center">
                {product.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.image} alt={product.name} className="w-full h-full object-contain p-1" />
                ) : (
                  <span className="text-[10px] text-gray-400">No image</span>
                )}
              </div>
              <p className="text-xs font-medium text-gray-900 line-clamp-2 min-h-[2rem]">{product.name}</p>
              <p className="mt-1 text-sm font-bold text-[#003d7a]">{formatPrice(product.price || 0)}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default RecentlyViewed;
