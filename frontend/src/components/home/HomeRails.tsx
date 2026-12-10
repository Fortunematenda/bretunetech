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
  { slug: 'wireless-solutions', name: 'Wireless Solutions' },
  { slug: 'network-switches', name: 'Network Switches' },
  { slug: 'wifi', name: 'Wi-Fi' },
] as const;
/** Child/alias categories already covered by a pinned parent — never show a second rail. */
const RAIL_ALIAS_SLUGS = new Set([
  'antennas',
  'outdoor-wireless',
  'point-to-point-links',
  'wireless-bridges',
  'routers',
  'mesh-wifi-systems',
  'access-points',
  'wifi-extenders',
  'networking',
]);
const NETWORKING_RAIL_LIMIT = 18;
const NETWORKING_POOL = 80;
/** Cheap connector SKUs that dominated the networking rail after the category move. */
const NETWORKING_ACCESSORY_RE =
  /\b(rj45|modular\s*plug|boots?(?:\s+for|\s+rj45)?|cable\s*boot|midcoupler|keystone|faceplate|blanking\s*plate)\b/i;
/** Outdoor / PtP gear that belongs in Wireless, not the main networking plugs/routers row. */
const WIRELESS_GEAR_RE =
  /\b(lhg|litebeam|airmax|airfiber|wireless\s*wire|nanobeam|powerbeam|rocket|uisp|ptp|ptmp|\bcpe\b|antenna|dish|sector|bridge)\b/i;

function rvKey(userId?: string) {
  return `recentlyViewed_${userId ?? 'guest'}`;
}

type RailProduct = ProductCardProduct & {
  brand?: { slug?: string; name?: string };
  stockStatus?: string;
};

function hasProductImage(p: RailProduct): boolean {
  return Boolean(p.images?.some((img) => typeof img?.url === 'string' && img.url.trim().length > 0));
}

function isInStockForRail(p: RailProduct): boolean {
  if (p.stockStatus === 'out_of_stock') return false;
  if (typeof p.stockQuantity === 'number' && p.stockQuantity <= 0 && p.stockStatus !== 'low_stock') {
    return false;
  }
  return true;
}

/** Homepage rails: only sellable cards with a real photo. */
function filterRailReady(products: ProductCardProduct[]): ProductCardProduct[] {
  return products.filter((p) => hasProductImage(p as RailProduct) && isInStockForRail(p as RailProduct));
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** Mix brands and de-prioritise RJ45 plugs/boots so the rail looks like a real catalogue. */
function diversifyNetworkingRail(products: ProductCardProduct[], limit: number): ProductCardProduct[] {
  const ready = filterRailReady(products);
  if (ready.length <= limit) return shuffleInPlace([...ready]);

  const heroes: ProductCardProduct[] = [];
  const accessories: ProductCardProduct[] = [];
  for (const p of ready) {
    if (NETWORKING_ACCESSORY_RE.test(p.name || '') || Number(p.sellingPrice || 0) < 50) {
      accessories.push(p);
    } else {
      heroes.push(p);
    }
  }

  const byBrand = new Map<string, ProductCardProduct[]>();
  for (const p of shuffleInPlace(heroes.length >= Math.min(limit, 8) ? heroes : [...heroes, ...accessories])) {
    const brand = (p as RailProduct).brand;
    const key = String(brand?.slug || brand?.name || 'other').toLowerCase();
    const bucket = byBrand.get(key) || [];
    bucket.push(p);
    byBrand.set(key, bucket);
  }

  const queues = shuffleInPlace([...byBrand.values()].map((bucket) => shuffleInPlace(bucket)));
  const picked: ProductCardProduct[] = [];
  const seen = new Set<string>();
  let added = true;
  while (picked.length < limit && added) {
    added = false;
    for (const queue of queues) {
      while (queue.length > 0) {
        const next = queue.shift()!;
        if (seen.has(next.id)) continue;
        seen.add(next.id);
        picked.push(next);
        added = true;
        break;
      }
      if (picked.length >= limit) break;
    }
  }

  // At most a couple of accessories if we still have slots.
  for (const p of shuffleInPlace(accessories)) {
    if (picked.length >= limit) break;
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    picked.push(p);
  }

  return shuffleInPlace(picked).slice(0, limit);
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

async function listCategory(
  slug: string,
  limit = 12,
  opts?: { diversify?: boolean; excludeIds?: Set<string> },
): Promise<ProductCardProduct[]> {
  try {
    const fetchLimit = opts?.diversify ? Math.max(limit * 4, NETWORKING_POOL) : Math.max(limit * 3, 24);
    const data = await productsApi.list({
      category: slug,
      limit: String(fetchLimit),
      inStock: 'true',
      // Prefer higher-value gear in the pool before we randomise/mix brands.
      ...(opts?.diversify ? { sort: 'price_desc' } : {}),
    });
    let products = filterRailReady((data.products || []) as ProductCardProduct[]);
    if (opts?.excludeIds?.size) {
      products = products.filter((p) => !opts.excludeIds!.has(p.id));
    }
    return opts?.diversify ? diversifyNetworkingRail(products, limit) : products.slice(0, limit);
  } catch {
    return [];
  }
}

/** Build a full Wireless row: category + antennas + outdoor gear from networking. */
async function listWirelessRail(limit: number, excludeIds: Set<string>): Promise<ProductCardProduct[]> {
  const [wireless, antennas, networkingPool] = await Promise.all([
    listCategory('wireless-solutions', limit, { diversify: true, excludeIds }),
    listCategory('antennas', limit, { diversify: true, excludeIds }),
    productsApi
      .list({ category: 'internet-networking', limit: String(NETWORKING_POOL), inStock: 'true', sort: 'price_desc' })
      .then((data) => filterRailReady((data.products || []) as ProductCardProduct[]))
      .catch(() => [] as ProductCardProduct[]),
  ]);

  const outdoor = networkingPool.filter(
    (p) => !excludeIds.has(p.id) && WIRELESS_GEAR_RE.test(p.name || ''),
  );
  const merged: ProductCardProduct[] = [];
  const seen = new Set<string>();
  for (const p of [...wireless, ...antennas, ...outdoor]) {
    if (seen.has(p.id) || excludeIds.has(p.id)) continue;
    seen.add(p.id);
    merged.push(p);
  }
  return diversifyNetworkingRail(merged, limit);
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
        const list = filterRailReady((data.products || []) as ProductCardProduct[]);
        setLiveFeatured(list.slice(0, 10));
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
      pinned.push({ id: pin.slug, name: pin.name, slug: pin.slug, _count: { products: MIN_PRODUCTS } });
    }
    const rest = categories.filter(
      (c) =>
        c?.slug &&
        c?.name &&
        !JUNK_RE.test(c.name.trim()) &&
        !RAIL_ALIAS_SLUGS.has(c.slug) &&
        !PINNED_HOME_RAILS.some((p) => p.slug === c.slug) &&
        (c._count?.products ?? 0) >= MIN_PRODUCTS,
    );
    // Networking first, then other stocked categories — up to 4 full rails.
    const merged = [...pinned, ...rest];
    const seen = new Set<string>();
    return merged.filter((c) => {
      if (seen.has(c.slug) || RAIL_ALIAS_SLUGS.has(c.slug)) return false;
      seen.add(c.slug);
      return true;
    }).slice(0, 4);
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

  // Build rails sequentially so the same SKU never appears in two Popular rows.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const usedIds = new Set<string>();
      const rails: Rail[] = [];

      for (const c of trendingCats) {
        if (cancelled) return;
        const isNetworking = c.slug === 'internet-networking';
        const isWireless = c.slug === 'wireless-solutions';
        let products: ProductCardProduct[] = [];

        if (isWireless) {
          products = await listWirelessRail(NETWORKING_RAIL_LIMIT, usedIds);
        } else if (isNetworking) {
          // Keep outdoor PtP gear for the Wireless row so Networking stays routers/switches/APs.
          const pool = await listCategory(c.slug, NETWORKING_POOL, { diversify: false, excludeIds: usedIds });
          const indoor = pool.filter((p) => !WIRELESS_GEAR_RE.test(p.name || ''));
          products = diversifyNetworkingRail(indoor.length >= MIN_PRODUCTS ? indoor : pool, NETWORKING_RAIL_LIMIT);
        } else {
          products = await listCategory(c.slug, NETWORKING_RAIL_LIMIT, {
            diversify: true,
            excludeIds: usedIds,
          });
        }

        products = products.filter((p) => !usedIds.has(p.id));
        // Same layout as Popular in Networking: only full product rows, no sparse filler tiles.
        if (products.length < MIN_PRODUCTS) continue;
        for (const p of products) usedIds.add(p.id);
        rails.push({
          key: c.slug,
          title: `Popular in ${c.name}`,
          href: `/products/category/${c.slug}`,
          products,
        });
      }

      if (!cancelled) setTrending(rails);
    })();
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
      {firstTrending && (
        <ProductRail key={firstTrending.key} title={firstTrending.title} href={firstTrending.href} products={firstTrending.products} />
      )}
      {after}
      {inspired.length >= MIN_PRODUCTS && <ProductRail title="More like what you viewed" products={inspired} />}
      {restTrending.map((r) => (
        <ProductRail key={r.key} title={r.title} href={r.href} products={r.products} />
      ))}
    </div>
  );
}
