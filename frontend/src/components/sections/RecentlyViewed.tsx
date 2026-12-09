'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';

interface RecentlyViewedProduct {
  id: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  originalPrice?: number;
  discount?: number;
  shippingDays?: number;
}

const RecentlyViewed = () => {
  const { user } = useAuthStore();
  const [products, setProducts] = useState<RecentlyViewedProduct[]>([]);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const pausedRef = React.useRef(false);

  useEffect(() => {
    const rvKey = `recentlyViewed_${user?.id ?? 'guest'}`;

    const loadRecentlyViewed = () => {
      try {
        const stored = localStorage.getItem(rvKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          setProducts(parsed.slice(0, 10));
        } else {
          setProducts([]);
        }
      } catch (error) {
        console.error('Error loading recently viewed:', error);
      }
    };

    loadRecentlyViewed();

    const handleStorageChange = () => loadRecentlyViewed();
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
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
    const rvKey = `recentlyViewed_${user?.id ?? 'guest'}`;
    localStorage.removeItem(rvKey);
    setProducts([]);
  };

  if (products.length === 0) {
    return null; // Don't show section if no recently viewed products
  }

  // Fewer items than fit on a row: hide the scroll arrows.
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
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              aria-label="Scroll recently viewed right"
              className={`${arrowsDisplay} w-7 h-7 items-center justify-center border border-gray-300 bg-white rounded-full text-gray-500 hover:text-[#003d7a] hover:border-[#003d7a] transition-colors`}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex items-stretch gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ scrollSnapType: 'x mandatory' }}
        >
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              className="shrink-0 w-[calc(85%)] sm:w-[calc(50%-6px)] md:w-[calc(33.333%-8px)] lg:w-[calc(25%-9px)] xl:w-[calc(20%-10px)] group"
              style={{ scrollSnapAlign: 'start' }}
            >
              <div className="h-full flex items-center gap-3 bg-white rounded-lg p-2 border border-gray-200 hover:shadow-md hover:border-[#003d7a] transition-all duration-200">
                <div className="w-16 h-16 shrink-0 rounded-md bg-white overflow-hidden flex items-center justify-center">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <Clock className="w-5 h-5 text-gray-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-medium text-gray-900 line-clamp-2 group-hover:text-[#003d7a] transition-colors">
                    {product.name}
                  </h4>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-sm font-bold text-[#003d7a]">{formatPrice(product.price)}</span>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <span className="text-[10px] text-gray-400 line-through whitespace-nowrap">
                        {formatPrice(product.originalPrice)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default RecentlyViewed;
