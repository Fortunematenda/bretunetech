'use client';

import { useEffect, useMemo, useState } from 'react';
import ProductRail from '@/components/home/ProductRail';
import type { ProductCardProduct } from '@/components/ui/ProductCard';
import { productsApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

type Category = { id: string; name: string; slug: string; _count?: { products?: number } };
type Rail = { key: string; title: string; href: string; products: ProductCardProduct[] };

const JUNK_RE = /:|^general$|^material|^brand name/i;
const MIN_PRODUCTS = 4;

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
 * Takealot-style stack of product rows:
 * Pick up where you left off → What to explore next → [middle] → Trending in … → Inspired by your browsing.
 */
export default function HomeRails({ categories, featured, middle, after }: Props) {
  const { user } = useAuthStore();
  const [viewed, setViewed] = useState<ProductCardProduct[]>([]);
  const [viewedCats, setViewedCats] = useState<string[]>([]);
  const [trending, setTrending] = useState<Rail[]>([]);
  const [inspired, setInspired] = useState<ProductCardProduct[]>([]);

  const trendingCats = useMemo(
    () =>
      categories
        .filter((c) => c?.slug && c?.name && !JUNK_RE.test(c.name.trim()) && (c._count?.products ?? MIN_PRODUCTS) >= MIN_PRODUCTS)
        .slice(0, 3),
    [categories]
  );

  // Recently viewed, refreshed from the API so price and stock are current.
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

  // Trending in top categories.
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      trendingCats.map(async (c) => ({
        key: c.slug,
        title: `Trending in ${c.name}`,
        href: `/products/category/${c.slug}`,
        products: await listCategory(c.slug),
      }))
    ).then((rails) => {
      if (!cancelled) setTrending(rails.filter((r) => r.products.length >= MIN_PRODUCTS));
    });
    return () => {
      cancelled = true;
    };
  }, [trendingCats]);

  // Inspired by your browsing: more from the categories they looked at, minus what they saw.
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

  const clearViewed = () => {
    try {
      localStorage.removeItem(rvKey(user?.id));
    } catch {
      /* ignore */
    }
    setViewed([]);
    setViewedCats([]);
  };

  const [firstTrending, ...restTrending] = trending;

  return (
    <div className="divide-y divide-gray-100">
      <ProductRail
        title="Pick up where you left off"
        products={viewed}
        action={
          <button
            type="button"
            onClick={clearViewed}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:border-gray-400"
          >
            Clear all
          </button>
        }
      />
      <ProductRail title="What to explore next" href="/products?featured=true" products={featured} />
      {middle}
      {firstTrending && <ProductRail key={firstTrending.key} title={firstTrending.title} href={firstTrending.href} products={firstTrending.products} />}
      {after}
      {inspired.length >= MIN_PRODUCTS && <ProductRail title="Inspired by your browsing" products={inspired} />}
      {restTrending.map((r) => (
        <ProductRail key={r.key} title={r.title} href={r.href} products={r.products} />
      ))}
    </div>
  );
}
