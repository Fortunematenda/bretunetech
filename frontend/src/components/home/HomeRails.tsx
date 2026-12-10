'use client';

import { useEffect, useMemo, useState } from 'react';
import ProductRail from '@/components/home/ProductRail';
import type { ProductCardProduct } from '@/components/ui/ProductCard';
import { productsApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

type Category = { id: string; name: string; slug: string; _count?: { products?: number } };
type Rail = { key: string; title: string; href: string; products: ProductCardProduct[] };

const JUNK_RE = /:|^general$|^material|^brand name/i;
// A row needs at least a full line (6 on desktop) or it looks half empty.
const MIN_PRODUCTS = 6;
// Category rows still show with fewer products; the rest of the line is filled with tiles.
const MIN_CATEGORY_PRODUCTS = 2;
/** Always lead with networking the way CCTV used to dominate the homepage rails. */
const PINNED_HOME_RAILS = [
  { slug: 'internet-networking', name: 'Internet & Networking' },
  { slug: 'network-switches', name: 'Network Switches' },
  { slug: 'wifi', name: 'Wi-Fi' },
  { slug: 'wireless-solutions', name: 'Wireless Solutions' },
] as const;
const NETWORKING_RAIL_LIMIT = 18;

function rvKey(userId?: string) {
  return `recentlyViewed_${userId ?? 'guest'}`;
}

function readViewed(userId?: string): any[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(rvKey(userId)) || '[]');
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

/** Fallback when a product can no longer be fetched: build a card from what we stored. */
function fromStored(p: any): ProductCardProduct {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    sellingPrice: Number(p.price) || 0,
    originalPrice: p.originalPrice ? Number(p.originalPrice) : undefined,
    condition: 'NEW',
    images: p.image ? [{ url: p.image }] : [],
    stockQuantity: 20,
    shippingDays: p.shippingDays,
  };
}

async function listCategory(slug: string, limit = 12): Promise<ProductCardProduct[]> {
  try {
    const data = await productsApi.list({ category: slug, limit: String(limit) });
    return (data.products || []) as ProductCardProduct[];
  } catch {
    return [];
  }
}

interface Props {
  categories: Category[];
  /** Server-fetched featured list (already in the API's public shape is not guaranteed). */
  featured: ProductCardProduct[];
  /** Rendered between the first rails (e.g. promo tiles). */
  middle?: React.ReactNode;
  /** Rendered after the trending rails (e.g. daily deals). */
  after?: React.ReactNode;
}

/**
 * Stack of product rows under the hero:
 * Featured picks → [middle] → Popular in … → [after] → More like what you viewed → more Popular in ….
 */
export default function HomeRails({ categories, featured, middle, after }: Props) {
  const { user } = useAuthStore();
  const [viewed, setViewed] = useState<ProductCardProduct[]>([]);
  const [viewedCats, setViewedCats] = useState<string[]>([]);
  const [trending, setTrending] = useState<Rail[]>([]);
  const [inspired, setInspired] = useState<ProductCardProduct[]>([]);
  // The server copy can be up to a minute old; refresh it in the browser so newly featured products show at once.
  const [liveFeatured, setLiveFeatured] = useState<ProductCardProduct[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    productsApi
      .list({ featured: 'true', limit: '20' })
      .then((data) => {
        if (cancelled) return;
        const list = (data.products || []) as any[];
        const rank = (p: any) => (p.stockStatus === 'out_of_stock' ? 2 : p.stockStatus === 'low_stock' ? 1 : 0);
        setLiveFeatured([...list].sort((a, b) => rank(a) - rank(b)).slice(0, 10) as ProductCardProduct[]);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const trendingCats = useMemo(() => {
    const bySlug = new Map(categories.filter((c) => c?.slug).map((c) => [c.slug, c]));
    const pinned: Category[] = [];
    for (const pin of PINNED_HOME_RAILS) {
      const existing = bySlug.get(pin.slug);
      if (existing) {
        pinned.push(existing);
        continue;
      }
      // Still try fetching even if the category list omitted an empty/legacy slug.
      pinned.push({ id: pin.slug, name: pin.name, slug: pin.slug, _count: { products: MIN_CATEGORY_PRODUCTS } });
    }
    const rest = categories.filter(
      (c) =>
        c?.slug &&
        c?.name &&
        !JUNK_RE.test(c.name.trim()) &&
        !PINNED_HOME_RAILS.some((p) => p.slug === c.slug) &&
        (c._count?.products ?? MIN_CATEGORY_PRODUCTS) >= MIN_CATEGORY_PRODUCTS,
    );
    // Networking first, then other stocked categories — up to 5 rails total.
    const merged = [...pinned, ...rest];
    const seen = new Set<string>();
    return merged.filter((c) => {
      if (seen.has(c.slug)) return false;
      seen.add(c.slug);
      return true;
    }).slice(0, 5);
  }, [categories]);

  // Recently viewed products (used to pick the 'More like what you viewed' categories).
  useEffect(() => {
    let cancelled = false;
    const stored = readViewed(user?.id);
    if (stored.length === 0) {
      setViewed([]);
      setViewedCats([]);
      return;
    }
    Promise.all(
      stored.map((p) =>
        productsApi
          .getBySlug(p.slug)
          .then((full) => (full?.id ? (full as ProductCardProduct) : fromStored(p)))
          .catch(() => fromStored(p))
      )
    ).then((items) => {
      if (cancelled) return;
      setViewed(items);
      const counts = new Map<string, number>();
      items.forEach((it, i) => {
        const slug = it.category?.slug || stored[i]?.categorySlug;
        if (slug) counts.set(slug, (counts.get(slug) ?? 0) + 1);
      });
      setViewedCats([...counts.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s).slice(0, 2));
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Popular in networking (+ other top categories), with a fuller networking row.
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      trendingCats.map(async (c) => {
        const isNetworking = PINNED_HOME_RAILS.some((p) => p.slug === c.slug);
        return {
          key: c.slug,
          title: `Popular in ${c.name}`,
          href: `/products/category/${c.slug}`,
          products: await listCategory(c.slug, isNetworking ? NETWORKING_RAIL_LIMIT : 12),
        };
      }),
    ).then((rails) => {
      if (!cancelled) setTrending(rails.filter((r) => r.products.length >= MIN_CATEGORY_PRODUCTS));
    });
    return () => {
      cancelled = true;
    };
  }, [trendingCats]);

  // More like what you viewed: more from the categories they looked at, minus what they saw.
  useEffect(() => {
    let cancelled = false;
    if (viewedCats.length === 0) {
      setInspired([]);
      return;
    }
    const seen = new Set(viewed.map((v) => v.id));
    Promise.all(viewedCats.map((slug) => listCategory(slug, 12))).then((lists) => {
      if (cancelled) return;
      const merged: ProductCardProduct[] = [];
      const ids = new Set<string>();
      // Interleave so both categories show up.
      for (let i = 0; i < 12; i++) {
        for (const list of lists) {
          const p = list[i];
          if (p && !seen.has(p.id) && !ids.has(p.id)) {
            ids.add(p.id);
            merged.push(p);
          }
        }
      }
      setInspired(merged.slice(0, 12));
    });
    return () => {
      cancelled = true;
    };
  }, [viewedCats, viewed]);

  const [firstTrending, ...restTrending] = trending;

  return (
    <div className="divide-y divide-gray-100">
      <ProductRail title="Featured picks" href="/products?featured=true" products={liveFeatured ?? featured} />
      {middle}
      {firstTrending && <ProductRail key={firstTrending.key} title={firstTrending.title} href={firstTrending.href} products={firstTrending.products} fillShortRow />}
      {after}
      {inspired.length >= MIN_PRODUCTS && <ProductRail title="More like what you viewed" products={inspired} />}
      {restTrending.map((r) => (
        <ProductRail key={r.key} title={r.title} href={r.href} products={r.products} fillShortRow />
      ))}
    </div>
  );
}
