'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BatteryCharging, Cctv, FileText, Tag, Wifi, Wrench } from 'lucide-react';
import { fetchActiveAds } from '@/lib/ads-cache';

type Tile = { id: string; title: string; subtitle?: string; cta?: string; href: string; imageUrl?: string; backgroundColor?: string };

const DEFAULT_TILES = [
  { id: 'd1', title: 'Installation services', subtitle: 'Wi-Fi, networking and CCTV set up on site', cta: 'Book a visit', href: '/services', image: '/assets/promo/installation.webp', Icon: Wrench, bg: 'from-[#003d7a] to-[#0062c4]' },
  { id: 'd5', title: 'Wi-Fi & networking', subtitle: 'Routers, mesh systems and networking essentials', cta: 'Shop now', href: '/products?search=wifi', image: '/assets/promo/wifi-networking.webp', Icon: Wifi, bg: 'from-sky-700 to-cyan-500' },
  { id: 'd2', title: 'CCTV & security', subtitle: 'Cameras, NVRs and complete kits', cta: 'Shop CCTV', href: '/products?search=cctv', image: '/assets/promo/cctv-security.webp', Icon: Cctv, bg: 'from-slate-800 to-slate-600' },
  { id: 'd6', title: 'Power & backup', subtitle: 'UPS, inverters and reliable backup power', cta: 'Shop now', href: '/products?search=ups', image: '/assets/promo/power-backup.webp', Icon: BatteryCharging, bg: 'from-amber-600 to-yellow-500' },
  { id: 'd3', title: "Today's deals", subtitle: 'Limited-time prices on top brands', cta: 'See deals', href: '/products?discount=true', image: '/assets/promo/todays-deals.webp', Icon: Tag, bg: 'from-red-600 to-orange-500' },
  { id: 'd4', title: 'Business quote', subtitle: 'Bulk pricing and written quotes', cta: 'Get a quote', href: '/quote', image: '/assets/promo/business-quote.webp', Icon: FileText, bg: 'from-emerald-700 to-emerald-500' },
];

/** Six promo tiles. Uses "Home promo tile" ads from Admin → Ads when present. */
export default function PromoTiles() {
  const [tiles, setTiles] = useState<Tile[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchActiveAds().then((ads) => {
      if (cancelled) return;
      const fromAdmin = (ads || [])
        .filter((a: any) => a?.type === 'home-tile' && a?.href)
        .sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .slice(0, 6)
        .map((a: any) => ({ id: a.id, title: a.title, subtitle: a.subtitle, cta: a.cta, href: a.href, imageUrl: a.imageUrl, backgroundColor: a.backgroundColor }));
      setTiles(fromAdmin);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Admin tiles come first; built-in tiles fill any remaining slots so the row is always 6.
  const adminTiles = tiles ?? [];
  const fillers = DEFAULT_TILES.slice(0, Math.max(0, 6 - adminTiles.length));

  return (
    <section className="bg-white px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {adminTiles.map((t) => (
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
        ))}
        {fillers.map(({ id, title, subtitle, cta, href, image, Icon, bg }) =>
          image ? (
            <Link
              key={id}
              href={href}
              className="group relative block aspect-[4/5] overflow-hidden rounded-xl"
              aria-label={`${title}: ${cta}`}
            >
              <Image
                src={image}
                alt={`${title}. ${subtitle}`}
                fill
                sizes="(min-width: 1280px) 210px, (min-width: 640px) 33vw, 50vw"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </Link>
          ) : (
          <Link
            key={id}
            href={href}
            className={`group relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-br ${bg} p-5 text-white`}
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
          )
        )}
      </div>
    </section>
  );
}
