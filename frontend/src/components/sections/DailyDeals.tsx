'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { productsApi } from '@/lib/api';
import { isBot } from '@/lib/is-bot';

interface DealProduct {
  id: string;
  slug: string;
  name: string;
  price: number;
  originalPrice: number;
  image: string;
  discount: number;
}

function mapDealProduct(product: any): DealProduct | null {
  const price = Number(product.sellingPrice);
  const originalPrice = Number(product.originalPrice);
  if (!Number.isFinite(price) || !Number.isFinite(originalPrice) || originalPrice <= price) {
    return null;
  }

  const expiresAt = product.discountExpiresAt ? new Date(product.discountExpiresAt) : null;
  if (expiresAt && !Number.isNaN(expiresAt.getTime()) && expiresAt.getTime() <= Date.now()) {
    return null;
  }

  const image =
    product.images?.find((img: any) => img.isPrimary)?.url ||
    product.images?.[0]?.url ||
    '/assets/placeholder.svg';

  return {
    id: product.id,
    slug: product.slug,
    name: product.displayName || product.name,
    price,
    originalPrice,
    image,
    discount: Math.round(((originalPrice - price) / originalPrice) * 100),
  };
}

const DailyDeals = () => {
  const [products, setProducts] = useState<DealProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isBot()) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchDeals = async () => {
      try {
        const response = await productsApi.list({
          discount: 'true',
          inStock: 'true',
          limit: '24',
        });
        if (cancelled) return;

        const deals = ((response.products || []) as any[])
          .map(mapDealProduct)
          .filter((p): p is DealProduct => Boolean(p))
          .sort((a, b) => b.discount - a.discount || a.price - b.price)
          .slice(0, 4);

        setProducts(deals);
      } catch (error) {
        console.error('Failed to fetch daily deals:', error);
        if (!cancelled) setProducts([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchDeals();
    return () => {
      cancelled = true;
    };
  }, []);

  const getVisibleCount = () => {
    if (typeof window === 'undefined') return 5;
    if (window.innerWidth < 480) return 2;
    if (window.innerWidth < 768) return 3;
    if (window.innerWidth < 1024) return 4;
    return 5;
  };

  const scroll = (dir: 'left' | 'right') => {
    if (scrollRef.current) {
      const slotWidth = scrollRef.current.offsetWidth / getVisibleCount();
      scrollRef.current.scrollBy({ left: dir === 'left' ? -slotWidth : slotWidth, behavior: 'smooth' });
    }
  };

  if (loading || products.length === 0) {
    return null;
  }

  // Fill the row when there are only a few deals, instead of leaving empty slots.
  const count = products.length;
  const desktopWidth =
    count === 3 ? 'lg:w-[calc(33.333%-8px)]' : count <= 4 ? 'lg:w-[calc(25%-9px)]' : 'lg:w-[calc(20%-10px)]';
  const arrowsDisplay = count > 5 ? 'flex' : count > 4 ? 'flex lg:hidden' : count > 3 ? 'flex md:hidden' : 'flex sm:hidden';

  return (
    <section className="py-5 px-4 sm:px-6 lg:px-8 relative overflow-hidden bg-gradient-to-br from-red-50 via-orange-50 to-red-100 border-b border-red-200">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-10 -left-10 w-40 h-40 bg-gradient-to-br from-red-500/10 to-orange-500/10 rounded-full blur-3xl" />
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-gradient-to-bl from-red-500/10 to-orange-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-gradient-to-tr from-red-500/10 to-orange-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-gradient-to-tl from-red-500/10 to-orange-500/10 rounded-full blur-3xl" />
        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: `repeating-linear-gradient(
              45deg,
              transparent,
              transparent 10px,
              rgba(239, 68, 68, 0.1) 10px,
              rgba(239, 68, 68, 0.1) 20px
            )`,
          }}
        />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="bg-gradient-to-r from-red-500 to-red-600 text-white px-3 py-1.5 rounded-lg shadow-lg flex items-center gap-1.5">
                <span className="text-sm font-bold leading-none">%</span>
                <span className="font-bold text-sm">Daily Deals</span>
              </div>
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-red-700 transform rotate-45" />
            </div>
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-amber-400 text-amber-900 text-xs font-bold rounded-full">
              <span className="w-1.5 h-1.5 bg-amber-700 rounded-full" />
              <span>LIMITED TIME</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/products?discount=true"
              className="text-sm font-semibold text-red-600 hover:text-red-700 transition-colors bg-white/80 backdrop-blur px-3 py-1.5 rounded-lg shadow-sm hover:shadow-md"
            >
              View All
            </Link>
            <button
              type="button"
              onClick={() => scroll('left')}
              className={`${arrowsDisplay} w-9 h-9 items-center justify-center bg-white/80 backdrop-blur border border-red-200 rounded-full text-red-600 hover:bg-red-500 hover:text-white hover:border-red-500 transition-all duration-200 shadow-sm hover:shadow-md`}
              aria-label="Scroll deals left"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              className={`${arrowsDisplay} w-9 h-9 items-center justify-center bg-white/80 backdrop-blur border border-red-200 rounded-full text-red-600 hover:bg-red-500 hover:text-white hover:border-red-500 transition-all duration-200 shadow-sm hover:shadow-md`}
              aria-label="Scroll deals right"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex items-stretch gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ scrollSnapType: 'x mandatory' }}
        >
          {products.map((product, index) => (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              className={`shrink-0 w-[calc(50%-6px)] sm:w-[calc(33.333%-8px)] md:w-[calc(25%-9px)] ${desktopWidth} group`}
              style={{ scrollSnapAlign: 'start' }}
            >
              <div className="h-full bg-white rounded-xl p-2.5 border border-red-100 hover:shadow-lg hover:border-red-300 hover:-translate-y-0.5 transition-all duration-200 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none" />

                {index === 0 && (
                  <div className="absolute top-0 right-0 z-20 p-2">
                    <div className="bg-gradient-to-r from-amber-400 to-amber-500 text-amber-900 text-[10px] font-bold px-2 py-1 rounded-full shadow-lg">
                      🔥 HOT
                    </div>
                  </div>
                )}

                <div className="relative aspect-[4/3] bg-white rounded-lg mb-2 overflow-hidden">
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    className="w-full h-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                  />
                  {product.discount > 0 && (
                    <div className="absolute top-2 left-2">
                      <div className="bg-gradient-to-r from-red-500 to-red-600 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                        {product.discount}% OFF
                      </div>
                    </div>
                  )}
                </div>

                <h4 className="text-[13px] font-medium leading-snug text-gray-900 mb-1 line-clamp-2 group-hover:text-red-600 transition-colors min-h-[2.4rem]">
                  {product.name}
                </h4>

                <div className="flex items-center gap-1.5">
                  <p className="text-base font-bold text-red-600">{formatPrice(product.price)}</p>
                  <p className="text-xs text-gray-400 line-through whitespace-nowrap">
                    {formatPrice(product.originalPrice)}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default DailyDeals;
