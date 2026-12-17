'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Package,
  ShoppingCart,
  TrendingDown,
  Zap,
  Check,
  ArrowRight,
  MessageCircle,
  FileText,
  CheckCircle2,
  Phone,
} from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { useCartStore } from '@/store/cart-store';
import { bundlesApi } from '@/lib/api';
import { brand } from '@/lib/brand';
import { TrackedWhatsAppLink } from '@/components/analytics/TrackedLinks';

export default function BundlesPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const addItem = useCartStore((s) => s.addItem);
  const items = useCartStore((s) => s.items);
  const [bundles, setBundles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    bundlesApi
      .list({ active: 'true' })
      .then((data) => setBundles(Array.isArray(data) ? data : []))
      .catch(() => setBundles([]))
      .finally(() => setLoading(false));
  }, []);

  const addBundle = (bundle: any) => {
    addItem({
      bundleId: bundle.id,
      name: bundle.name,
      price: bundle.bundlePrice,
      quantity: 1,
      type: 'bundle',
      image: bundle.imageUrl || '',
    });
  };

  const categories = ['All', ...Array.from(new Set(bundles.map((b) => b.category?.name).filter(Boolean)))] as string[];
  const visibleBundles = activeCategory === 'All' ? bundles : bundles.filter((b) => b.category?.name === activeCategory);

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Header band — matches Services */}
      <div className="bg-gradient-to-br from-[#06264d] via-[#0a3466] to-[#003d7a] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-9 grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <nav aria-label="Breadcrumb" className="mb-2 text-xs text-blue-100/80">
              <Link href="/" className="hover:text-white">Home</Link>
              <span className="mx-1.5">/</span>
              <span className="text-white">Bundles</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              Curated bundles for <span className="text-orange-400">homes &amp; businesses</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-blue-50/90">
              Hand-picked kits for remote work, load shedding backup and small-business networks. Buy the kit and save
              versus buying each item separately.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/products"
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 px-4 py-2.5 text-sm font-semibold"
              >
                <Package className="w-4 h-4" /> Browse products
              </Link>
              <Link
                href="/quote"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/40 hover:bg-white/10 px-4 py-2.5 text-sm font-semibold"
              >
                <FileText className="w-4 h-4" /> Request a Quote
              </Link>
              <TrackedWhatsAppLink
                location="bundles_hub_header"
                href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent("Hi BretuneTech! I'd like help choosing a bundle kit.")}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 hover:bg-green-500 px-4 py-2.5 text-sm font-semibold"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </TrackedWhatsAppLink>
            </div>
          </div>
          <ul className="hidden sm:grid grid-cols-2 gap-2.5 text-sm">
            {[
              ['Kit pricing', 'Cheaper than buying separately'],
              ['Ready to ship', 'Pre-matched products that work together'],
              ['Homes & offices', 'From WFH setups to small networks'],
              ['Need a custom kit?', 'WhatsApp us with your requirements'],
            ].map(([title, text]) => (
              <li key={title} className="rounded-xl border border-white/15 bg-white/5 p-3">
                <span className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {title}
                </span>
                <span className="mt-0.5 block text-xs text-blue-100/80">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-4">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900">Available kits</h2>
          {categories.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setActiveCategory(c)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border transition ${
                    activeCategory === c
                      ? 'bg-[#003d7a] border-[#003d7a] text-white'
                      : 'bg-white border-gray-200 text-gray-700 hover:border-[#003d7a]/40'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" /> {c}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-64 rounded-2xl bg-white ring-1 ring-gray-200 animate-pulse" />
            ))}
          </div>
        )}

        {!loading && visibleBundles.length === 0 && (
          <div className="rounded-2xl bg-white p-10 text-center ring-1 ring-gray-200 mb-8">
            <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-700 font-semibold">No bundles available yet.</p>
            <p className="text-sm text-gray-500 mt-1">Check back soon, or ask us to build a custom kit.</p>
            <TrackedWhatsAppLink
              location="bundles_empty"
              href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent('Hi BretuneTech! Can you build a custom kit for me?')}`}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-green-600 hover:bg-green-500 px-4 py-2.5 text-sm font-semibold text-white"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp us
            </TrackedWhatsAppLink>
          </div>
        )}

        {!loading && visibleBundles.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-8">
            {visibleBundles.map((bundle) => {
              const itemsTotal = (bundle.items || []).reduce(
                (s: number, i: any) => s + (i.product?.sellingPrice || 0) * (i.quantity || 1),
                0,
              );
              const savings = itemsTotal > bundle.bundlePrice ? itemsTotal - bundle.bundlePrice : 0;
              const pct = itemsTotal > 0 && savings > 0 ? Math.round((savings / itemsTotal) * 100) : 0;
              const inCart = items.some((i) => i.bundleId === bundle.id);

              return (
                <article
                  key={bundle.id}
                  className="group flex flex-col rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-gray-200 transition hover:ring-[#003d7a]/40 hover:shadow-md"
                >
                  <div className="flex gap-4">
                    <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl bg-gray-50 ring-1 ring-gray-100 overflow-hidden flex items-center justify-center">
                      {bundle.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={bundle.imageUrl}
                          alt={bundle.name}
                          className="w-full h-full object-contain p-2"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <Package className="w-8 h-8 text-gray-300" />
                      )}
                      {pct > 0 && (
                        <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          <TrendingDown className="w-3 h-3" /> {pct}%
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold text-gray-900 leading-snug">
                        <Link href={`/bundles/${bundle.slug || bundle.id}`} className="hover:text-[#003d7a]">
                          {bundle.name}
                        </Link>
                      </h3>
                      {bundle.description && (
                        <p className="mt-1 text-xs text-gray-600 leading-relaxed line-clamp-2">{bundle.description}</p>
                      )}
                      <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#003d7a]">
                        <Package className="w-3.5 h-3.5" /> {(bundle.items || []).length} items included
                      </p>
                      <div className="mt-2">
                        {savings > 0 && (
                          <span className="mr-2 text-xs text-gray-400 line-through">{formatPrice(itemsTotal)}</span>
                        )}
                        <span className="text-lg font-bold text-[#003d7a]">{formatPrice(bundle.bundlePrice)}</span>
                        {savings > 0 && (
                          <span className="ml-2 text-[11px] font-semibold text-emerald-600">
                            Save {formatPrice(savings)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1.5 border-t border-gray-100 pt-3">
                    {(bundle.items || []).slice(0, 4).map((it: any, idx: number) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-gray-600">
                        <Check className="w-3.5 h-3.5 text-[#003d7a] shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{it.product?.name || it.name}</span>
                        {it.product?.images?.[0]?.url ? null : (
                          <Zap className="w-3 h-3 text-gray-300 shrink-0 ml-auto hidden" />
                        )}
                      </li>
                    ))}
                    {(bundle.items || []).length > 4 && (
                      <li className="text-[11px] text-gray-400 pl-5">
                        +{(bundle.items || []).length - 4} more items
                      </li>
                    )}
                  </ul>

                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <Link
                      href={`/bundles/${bundle.slug || bundle.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#003d7a] hover:underline"
                    >
                      View kit <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => addBundle(bundle)}
                      className={`ml-auto inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition ${
                        inCart ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-orange-500 hover:bg-orange-400'
                      }`}
                    >
                      {inCart ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Add another
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="w-3.5 h-3.5" /> Add to cart
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* CTA — matches Services */}
        <div className="rounded-2xl bg-gradient-to-br from-[#06264d] to-[#003d7a] p-5 sm:p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-bold">
              <Phone className="w-5 h-5 text-orange-400" /> Need a custom kit?
            </h2>
            <p className="mt-1 text-sm text-blue-100">
              Tell us the site and what you need. We can build a bundle and send a written quote.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 shrink-0">
            <Link
              href="/quote"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 font-semibold text-sm"
            >
              <FileText className="w-4 h-4" /> Request a Quote
            </Link>
            <TrackedWhatsAppLink
              location="bundles_hub_cta"
              href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent('Hi BretuneTech! I need a custom bundle kit quote.')}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 font-semibold text-sm"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp Us
            </TrackedWhatsAppLink>
          </div>
        </div>
      </div>
    </div>
  );
}
