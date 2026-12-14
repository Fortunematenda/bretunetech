'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingCart, ChevronRight, ArrowRight, Check, Flame, Wrench, MessageCircle, Truck, ShieldCheck, Headphones, Wifi, Router, RadioTower, Server, Network, Cctv, Zap, HardDrive, Cable, Laptop, Package } from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { productsApi } from '@/lib/api';
import { useCartStore } from '@/store/cart-store';
import { brand } from '@/lib/brand';
import { resolveBrandLogo } from '@/lib/brand-logos';
import { pickProductImageUrl } from '@/lib/product-image';
import { TrackedWhatsAppLink } from '@/components/analytics/TrackedLinks';
import ProjectPriceWizard from '@/components/leads/ProjectPriceWizard';

/* --- Types ---- */
interface Category { id: string; name: string; slug: string; imageUrl?: string; children?: Category[]; }
interface Brand { id: string; name: string; slug: string; logoUrl?: string; }
interface FeaturedProduct {
  id: string; slug: string; name: string; price: number;
  originalPrice?: number; image: string; badge?: string;
  stock: 'in' | 'low' | 'out'; shipsToday?: boolean; shippingDays?: number;
}

interface Props {
  categories: Category[];
  brands: Brand[];
  featuredProducts: FeaturedProduct[];
}

/* --- Category icon map --- */
type CatIcon = { Icon: React.ComponentType<{ className?: string }>; tint: string };
function getCatIcon(slug: string, name: string): CatIcon {
  const t = `${slug} ${name}`.toLowerCase();
  if (t.includes('wifi') || t.includes('wireless')) return { Icon: Wifi, tint: 'bg-blue-50 text-blue-600' };
  if (t.includes('router')) return { Icon: Router, tint: 'bg-blue-50 text-blue-600' };
  if (t.includes('access-point') || t.includes('access point')) return { Icon: RadioTower, tint: 'bg-cyan-50 text-cyan-600' };
  if (t.includes('switch')) return { Icon: Server, tint: 'bg-teal-50 text-teal-600' };
  if (t.includes('network')) return { Icon: Network, tint: 'bg-indigo-50 text-indigo-600' };
  if (t.includes('cctv') || t.includes('camera') || t.includes('surveillance')) return { Icon: Cctv, tint: 'bg-violet-50 text-violet-600' };
  if (t.includes('power') || t.includes('ups') || t.includes('inverter') || t.includes('battery')) return { Icon: Zap, tint: 'bg-amber-50 text-amber-600' };
  if (t.includes('storage') || t.includes('hard') || t.includes('ssd') || t.includes('drive')) return { Icon: HardDrive, tint: 'bg-rose-50 text-rose-600' };
  if (t.includes('cable') || t.includes('connector')) return { Icon: Cable, tint: 'bg-slate-100 text-slate-600' };
  if (t.includes('comput') || t.includes('laptop') || t.includes('tech')) return { Icon: Laptop, tint: 'bg-indigo-50 text-indigo-600' };
  if (t.includes('accessor') || t.includes('tool')) return { Icon: Wrench, tint: 'bg-slate-100 text-slate-600' };
  return { Icon: Package, tint: 'bg-sky-50 text-sky-600' };
}

/* Imported attribute values (e.g. "Brand Name Tp:link") sometimes end up as categories; keep them off the home page. */
function isShowableCategory(cat: Category): boolean {
  const n = cat.name.trim();
  return n.length > 0 && n.length <= 28 && !n.includes(':') && n.toLowerCase() !== 'general';
}

/* --- Section Header --- */
function SH({ title, href, icon }: { title: string; href: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-4 mb-3">
      <div className="flex items-center gap-1.5">
        {icon}
        <h2 className="text-[15px] font-bold text-gray-900">{title}</h2>
      </div>
      <Link href={href} className="flex items-center gap-0.5 text-[12px] font-semibold text-[#003d7a]">
        View all <ChevronRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}

/* --- Product card (2-col) --- */
function MobileProductCard({ product }: { product: FeaturedProduct }) {
  const addItem = useCartStore((s) => s.addItem);
  const [added, setAdded] = useState(false);
  const inStock = product.stock !== 'out';
  const discountPct = product.originalPrice && product.originalPrice > product.price
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : null;

  const handleCart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!inStock) return;
    addItem({ productId: product.id, name: product.name, price: product.price, quantity: 1, type: 'product', image: product.image });
    setAdded(true); setTimeout(() => setAdded(false), 1500);
  };

  return (
    <Link href={`/products/${product.slug}`} className="block h-full active:scale-[0.98] transition-transform">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_3px_rgba(16,24,40,0.06)] h-full flex flex-col p-2">
        <div className="relative w-full aspect-square rounded-xl bg-gray-50 overflow-hidden">
          <img src={product.image} alt={product.name}
            className={`w-full h-full object-contain p-3 mix-blend-multiply ${inStock ? '' : 'opacity-60'}`}
            onError={(e) => { (e.target as HTMLImageElement).src = '/assets/placeholder.svg'; }} />
          {discountPct && (
            <span className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">-{discountPct}%</span>
          )}
          {!inStock && (
            <span className="absolute bottom-2 left-2 text-[10px] font-semibold text-orange-700 bg-white/95 px-2 py-0.5 rounded-md border border-orange-200">On request</span>
          )}
        </div>
        <div className="pt-2 px-0.5 flex flex-col flex-1">
          <p className="text-[12px] font-medium text-gray-800 line-clamp-2 leading-snug mb-1.5 flex-1">{product.name}</p>
          <div className="flex items-end justify-between gap-1">
            <div className="min-w-0">
              {product.originalPrice && product.originalPrice > product.price && (
                <p className="text-[10px] text-gray-400 line-through leading-none mb-0.5">{formatPrice(product.originalPrice)}</p>
              )}
              <p className="text-[14px] font-bold text-gray-900 leading-tight">{formatPrice(product.price)}</p>
            </div>
            <button onClick={handleCart} disabled={!inStock} aria-label={`Add ${product.name} to cart`}
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                added ? 'bg-green-500 text-white' : inStock ? 'bg-[#003d7a] text-white active:bg-blue-900' : 'bg-gray-100 text-gray-300 cursor-not-allowed'
              }`}>
              {added ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}

/* --- Hero Slider with touch swipe --- */
function HeroSlider({ products }: { products: FeaturedProduct[] }) {
  const [current, setCurrent] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const touchX = useRef<number | null>(null);
  const slides = products.filter(p => p.stock !== 'out').slice(0, 5);
  if (slides.length === 0) return null;

  const go = useCallback((idx: number) => {
    setCurrent((idx + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length < 2) return;
    timerRef.current = setInterval(() => go(current + 1), 4500);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [current, go, slides.length]);

  const slide = slides[current];
  const discountPct = slide.originalPrice && slide.originalPrice > slide.price
    ? Math.round(((slide.originalPrice - slide.price) / slide.originalPrice) * 100) : null;

  return (
    <div className="px-3 pt-2 pb-1">
      <Link href={`/products/${slide.slug}`}>
        <div
          className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#003d7a] via-[#004b93] to-[#0062c4] min-h-[172px] flex"
          onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 40) go(current + (dx < 0 ? 1 : -1));
            touchX.current = null;
          }}
        >
          {/* Soft decorative glow */}
          <span className="pointer-events-none absolute -left-10 -bottom-12 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
          <span className="pointer-events-none absolute right-24 -top-10 w-28 h-28 rounded-full bg-orange-400/20 blur-2xl" />

          {/* Text */}
          <div className="flex-1 p-4 flex flex-col justify-between z-10 min-w-0">
            <div>
              <span className="inline-block bg-orange-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full mb-2 uppercase tracking-wide">
                {slide.badge || 'Featured'}
              </span>
              <h2 className="text-white font-bold text-[13px] leading-snug line-clamp-3 mb-1.5">{slide.name}</h2>
              {discountPct && (
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-[10px] text-white/60 line-through">{formatPrice(slide.originalPrice!)}</span>
                  <span className="bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">-{discountPct}%</span>
                </div>
              )}
              <p className="text-orange-300 font-extrabold text-base">{formatPrice(slide.price)}</p>
            </div>
            <span className="inline-flex items-center gap-1 bg-white text-[#003d7a] text-[11px] font-bold px-3 py-1.5 rounded-full self-start mt-2">
              Shop Now <ChevronRight className="w-3 h-3" />
            </span>
          </div>
          {/* Single visible slide = LCP candidate */}
          <div className="w-[40%] shrink-0 p-3 pl-0 flex items-center z-10">
            <div className="relative w-full aspect-square rounded-2xl bg-white shadow-lg overflow-hidden">
              <Image
                src={slide.image || '/assets/placeholder.svg'}
                alt={slide.name}
                fill
                sizes="40vw"
                className="object-contain p-3"
                priority
              />
            </div>
          </div>
        </div>
      </Link>
      {slides.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-2.5">
          {slides.map((_, i) => (
            <button key={i} onClick={() => go(i)}
              aria-label={`Show slide ${i + 1}`}
              className={`rounded-full transition-all duration-300 ${i === current ? 'w-5 h-1.5 bg-[#003d7a]' : 'w-1.5 h-1.5 bg-gray-300'}`} />
          ))}
        </div>
      )}
    </div>
  );
}

/* --- Continue Shopping Card --- */
function ContinueShoppingCard({ item }: { item: any }) {
  const addItem = useCartStore((s) => s.addItem);
  const [added, setAdded] = useState(false);
  const handleCart = (e: React.MouseEvent) => {
    e.preventDefault();
    addItem({ productId: item.id, name: item.name, price: item.price, quantity: 1, type: 'product', image: item.image });
    setAdded(true); setTimeout(() => setAdded(false), 1500);
  };
  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-50 last:border-0 active:bg-gray-50 transition-colors">
      <Link href={`/products/${item.slug}`} className="w-16 h-16 bg-gray-50 rounded-xl overflow-hidden shrink-0 flex items-center justify-center">
        <img src={item.image || '/assets/placeholder.svg'} alt={item.name}
          className="w-full h-full object-contain p-1.5 mix-blend-multiply"
          onError={(e) => { (e.target as HTMLImageElement).src = '/assets/placeholder.svg'; }} />
      </Link>
      <Link href={`/products/${item.slug}`} className="flex-1 min-w-0">
        <p className="text-[12px] font-semibold text-gray-900 line-clamp-2 leading-snug">{item.name}</p>
        <p className="text-[11px] font-bold text-[#003d7a] mt-0.5">{formatPrice(item.price)}</p>
        <p className="text-[10px] text-gray-400 mt-0.5">Viewed recently</p>
      </Link>
      <button onClick={handleCart}
        className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-colors ${
          added ? 'bg-green-500 text-white' : 'bg-[#003d7a] text-white'
        }`}>
        {added ? <Check className="w-3 h-3" /> : <ShoppingCart className="w-3 h-3" />}
        {added ? 'Added' : 'Add'}
      </button>
    </div>
  );
}

/* --- Main Component --- */
export default function MobileHomePage({ categories, brands, featuredProducts: serverFeatured }: Props) {
  // Server copy can be slightly stale; refresh in the browser so newly featured products show at once.
  const [liveFeatured, setLiveFeatured] = useState<FeaturedProduct[] | null>(null);
  const featuredProducts = liveFeatured ?? serverFeatured;

  useEffect(() => {
    let cancelled = false;
    productsApi.list({ featured: 'true', limit: '20' }).then((data: any) => {
      if (cancelled) return;
      const rank = (p: any) => (p.stockStatus === 'out_of_stock' ? 2 : p.stockStatus === 'low_stock' ? 1 : 0);
      const list = [...((data.products || []) as any[])].sort((a, b) => rank(a) - rank(b)).slice(0, 10);
      setLiveFeatured(list.map((p: any) => ({
        id: p.id,
        slug: p.slug,
        name: p.displayName || p.name,
        price: p.sellingPrice,
        originalPrice: p.originalPrice,
        image: pickProductImageUrl(p.images),
        badge: p.tags?.map((t: any) => t.tag).join(', ') || undefined,
        stock: (p.stockStatus === 'out_of_stock' ? 'out' : p.stockStatus === 'low_stock' ? 'low' : 'in') as 'in' | 'low' | 'out',
        shipsToday: p.stockQuantity > 0,
      })));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const [dealProducts, setDealProducts] = useState<FeaturedProduct[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<any[]>([]);

  useEffect(() => {
    let cancelled = false;
    import('@/lib/recently-viewed').then(({ resolveLiveRecentlyViewed }) => {
      resolveLiveRecentlyViewed().then(({ stored }) => {
        if (!cancelled) setRecentlyViewed(stored.slice(0, 5));
      });
    });

    productsApi.list({ discount: 'true', inStock: 'true', limit: '24' }).then((data: any) => {
      if (cancelled) return;
      const now = Date.now();
      const discounted = ((data.products || []) as any[])
        .filter((p: any) => {
          const original = Number(p.originalPrice);
          const price = Number(p.sellingPrice);
          if (!original || !price || original <= price) return false;
          if (p.discountExpiresAt) {
            const exp = new Date(p.discountExpiresAt).getTime();
            if (!Number.isNaN(exp) && exp <= now) return false;
          }
          return true;
        })
        .sort((a: any, b: any) => {
          const da = (a.originalPrice - a.sellingPrice) / a.originalPrice;
          const db = (b.originalPrice - b.sellingPrice) / b.originalPrice;
          return db - da;
        })
        .slice(0, 6)
        .map((p: any) => ({
          id: p.id,
          slug: p.slug,
          name: p.displayName || p.name,
          price: p.sellingPrice,
          originalPrice: p.originalPrice,
          image: pickProductImageUrl(p.images),
          badge: p.tags?.[0]?.tag,
          stock: (p.stockQuantity > 0 ? 'in' : 'out') as 'in' | 'out',
          shipsToday: p.stockQuantity > 0,
        }));
      setDealProducts(discounted);
    }).catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const displayedCategories = categories.filter(isShowableCategory).slice(0, 8);
  const displayedBrands = brands.slice(0, 10);

  const continueItems = recentlyViewed;

  return (
    <div className="bg-gray-50 pb-24 overflow-x-hidden">

      {/* Brand H1 for mobile SEO (visually hidden; the hero carries the visual weight) */}
      <h1 className="sr-only">BretuneTech: Networking, CCTV &amp; IT Solutions in Cape Town</h1>

      {/* Hero Slider */}
      <div className="bg-white pb-3">
        <HeroSlider products={featuredProducts} />
      </div>

      {/* Trust strip */}
      <div className="bg-white px-3 pb-3">
        <div className="grid grid-cols-3 divide-x divide-gray-100 rounded-xl bg-gray-50 py-2.5">
          {[
            { Icon: Truck, title: 'Fast delivery', sub: 'Nationwide' },
            { Icon: ShieldCheck, title: 'Warranty', sub: 'Genuine stock' },
            { Icon: Headphones, title: 'Expert help', sub: 'Local support' },
          ].map(({ Icon, title, sub }) => (
            <div key={title} className="flex flex-col items-center text-center px-1">
              <Icon className="w-4 h-4 text-[#003d7a] mb-1" />
              <p className="text-[11px] font-semibold text-gray-800 leading-tight">{title}</p>
              <p className="text-[10px] text-gray-500 leading-tight">{sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Shop by Category */}
      {displayedCategories.length >= 4 && (
        <div className="bg-white mt-2 pt-4 pb-3">
          <SH title="Shop by Category" href="/products" />
          <div className="grid grid-cols-4 gap-x-2 gap-y-3 px-4">
            {displayedCategories.map((cat) => {
              const { Icon, tint } = getCatIcon(cat.slug, cat.name);
              return (
                <Link key={cat.slug} href={`/products/category/${cat.slug}`}
                  className="flex flex-col items-center gap-1.5 active:scale-95 transition-transform">
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center overflow-hidden ${cat.imageUrl ? 'bg-gray-50 border border-gray-100' : tint}`}>
                    {cat.imageUrl
                      ? <img src={cat.imageUrl} alt="" className="w-full h-full object-contain p-2" />
                      : <Icon className="w-6 h-6" />}
                  </div>
                  <span className="text-[11px] font-medium text-gray-700 text-center leading-tight line-clamp-2 w-full">{cat.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Hot Deals: horizontal swipe row */}
      {dealProducts.length > 0 && (
        <div className="bg-white mt-2 pt-4 pb-4">
          <SH
            title="Hot Deals"
            href="/products?discount=true"
            icon={<Flame className="w-4 h-4 text-orange-500" />}
          />
          <div className="flex gap-2.5 overflow-x-auto px-3 pb-1 snap-x snap-mandatory scrollbar-hide" style={{ WebkitOverflowScrolling: 'touch' }}>
            {dealProducts.slice(0, 8).map(p => (
              <div key={p.id} className="w-[42%] shrink-0 snap-start">
                <MobileProductCard product={p} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <div className="bg-white mt-2 pt-4 pb-4">
          <SH title="Featured Products" href="/products?featured=true" />
          <div className="grid grid-cols-2 gap-2.5 px-3">
            {featuredProducts.slice(0, 6).map(p => <MobileProductCard key={p.id} product={p} />)}
          </div>
          <div className="px-4 mt-3">
            <Link href="/products"
              className="flex items-center justify-center gap-2 w-full py-3 bg-[#003d7a] text-white text-sm font-bold rounded-xl active:bg-blue-900 transition-colors">
              View All Products <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Project price wizard: quick lead capture */}
      <ProjectPriceWizard className="mt-2 bg-white py-4 !px-3" />

      {/* Services CTA */}
      <div className="bg-white mt-2 px-4 py-3">
        <div className="rounded-2xl bg-gradient-to-br from-[#003d7a] to-[#0055a4] p-4 text-white">
          <div className="flex items-start gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-bold leading-snug">Need installation or support?</p>
              <p className="text-[11px] text-blue-100 mt-0.5">Wi-Fi, networking, CCTV, MikroTik — Cape Town &amp; nationwide.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href="/quote"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 bg-white text-[#003d7a] text-[11px] font-bold rounded-xl">
              Get a Quote
            </Link>
            <Link href="/services"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 bg-white/10 border border-white/30 text-white text-[11px] font-semibold rounded-xl">
              View Services
            </Link>
            <TrackedWhatsAppLink
              location="mobile_home_services"
              href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent('Hi BretuneTech! I need help with an installation.')}`}
              className="inline-flex items-center justify-center w-10 bg-green-500 text-white rounded-xl"
              aria-label="WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
            </TrackedWhatsAppLink>
          </div>
        </div>
      </div>

      {/* Featured Brands */}
      {displayedBrands.length > 0 && (
        <div className="bg-white mt-2 pt-4 pb-3">
          <SH title="Featured Brands" href="/brands" />
          <div className="flex gap-2.5 overflow-x-auto px-4 pb-1 scrollbar-hide" style={{ WebkitOverflowScrolling: 'touch' }}>
            {displayedBrands.map((b) => {
              const logo = resolveBrandLogo(b);
              return (
              <Link key={b.slug} href={`/brands/${b.slug}`}
                className="shrink-0 flex flex-col items-center gap-1.5">
                <div className="w-[72px] h-11 bg-white border border-gray-200 rounded-xl flex items-center justify-center px-2 shadow-sm">
                  {logo
                    ? <img src={logo} alt={b.name} className="max-w-full max-h-full object-contain" />
                    : <span className="text-[10px] font-bold text-gray-700 text-center leading-tight">{b.name}</span>
                  }
                </div>
                <span className="text-[9px] text-gray-500 text-center font-medium">{b.name}</span>
              </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Continue Shopping */}
      {continueItems.length > 0 && (
        <div className="bg-white mt-2 pt-4 pb-1">
          <SH title="Continue Shopping" href="/products" />
          <div>
            {continueItems.slice(0, 4).map((item: any) => (
              <ContinueShoppingCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      )}

    </div>
  );
}