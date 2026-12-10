'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Cctv, FileText, Tag, Wrench } from 'lucide-react';
import { fetchActiveAds } from '@/lib/ads-cache';

type Tile = { id: string; title: string; subtitle?: string; cta?: string; href: string; imageUrl?: string; backgroundColor?: string };

const DEFAULT_TILES = [
  { id: 'd1', title: 'Installation services', subtitle: 'Wi-Fi, networking and CCTV set up on site', cta: 'Book a visit', href: '/services', Icon: Wrench, bg: 'from-[#003d7a] to-[#0062c4]' },
  { id: 'd2', title: 'CCTV & security', subtitle: 'Cameras, NVRs and complete kits', cta: 'Shop CCTV', href: '/products?search=cctv', Icon: Cctv, bg: 'from-slate-800 to-slate-600' },
  { id: 'd3', title: "Today's deals", subtitle: 'Limited-time prices on top brands', cta: 'See deals', href: '/products?discount=true', Icon: Tag, bg: 'from-red-600 to-orange-500' },
  { id: 'd4', title: 'Business quote', subtitle: 'Bulk pricing and written quotes', cta: 'Get a quote', href: '/quote', Icon: FileText, bg: 'from-emerald-700 to-emerald-500' },
];

/** Four promo tiles. Uses "Home promo tile" ads from Admin → Ads when present. */
export default function PromoTiles() {
  const [tiles, setTiles] = useState<Tile[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchActiveAds().then((ads) => {
      if (cancelled) return;
      const fromAdmin = (ads || [])
        .filter((a: any) => a?.type === 'home-tile' && a?.href)
        .sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .slice(0, 4)
        .map((a: any) => ({ id: a.id, title: a.title, subtitle: a.subtitle, cta: a.cta, href: a.href, imageUrl: a.imageUrl, backgroundColor: a.backgroundColor }));
      setTiles(fromAdmin);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const useAdmin = tiles && tiles.length > 0;

  return (
    <section className="bg-white px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 lg:grid-cols-4">
        {useAdmin
          ? tiles!.map((t) => (
              <Link
                key={t.id}
                href={t.href}
                className="group relative block aspect-[4/5] overflow-hidden rounded-xl border border-gray-200"
                style={!t.imageUrl ? { backgroundColor: t.backgroundColor || '#003d7a' } : undefined}
              >
                {t.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.imageUrl} alt={t.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                ) : (
                  <div className="flex h-full flex-col justify-end p-5 text-white">
                    <p className="text-lg font-bold">{t.title}</p>
                    {t.subtitle && <p className="mt-1 text-sm text-white/85">{t.subtitle}</p>}
                    {t.cta && <span className="mt-3 inline-flex w-fit rounded-full bg-white px-3 py-1.5 text-xs font-bold text-gray-900">{t.cta}</span>}
                  </div>
                )}
              </Link>
            ))
          : DEFAULT_TILES.map(({ id, title, subtitle, cta, href, Icon, bg }) => (
              <Link
                key={id}
                href={href}
                className={`group relative flex aspect-[4/3] flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-br ${bg} p-5 text-white lg:aspect-[4/5]`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <Icon className="pointer-events-none absolute -right-6 -bottom-6 h-36 w-36 text-white/10" aria-hidden="true" />
                <div className="relative">
                  <p className="text-lg font-bold leading-tight">{title}</p>
                  <p className="mt-1 text-sm text-white/85">{subtitle}</p>
                  <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-gray-900">
                    {cta}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
      </div>
    </section>
  );
}
