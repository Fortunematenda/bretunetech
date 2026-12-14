import { productsApi } from '@/lib/api';

export type StoredRecentProduct = {
  id: string;
  slug: string;
  name: string;
  price?: number;
  image?: string;
  originalPrice?: number;
  shippingDays?: number;
  categorySlug?: string;
};

export function recentlyViewedKey(userId?: string) {
  return `recentlyViewed_${userId ?? 'guest'}`;
}

export function readRecentlyViewed(userId?: string): StoredRecentProduct[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(recentlyViewedKey(userId)) || '[]');
    return Array.isArray(parsed) ? parsed.filter((p) => p?.slug).slice(0, 12) : [];
  } catch {
    return [];
  }
}

export function writeRecentlyViewed(items: StoredRecentProduct[], userId?: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(recentlyViewedKey(userId), JSON.stringify(items.slice(0, 12)));
  } catch {
    /* storage full/blocked */
  }
}

function isGoneStatus(err: unknown): boolean {
  const status = (err as { status?: number } | null)?.status;
  return status === 404 || status === 410;
}

/**
 * Re-check stored recently-viewed slugs against the catalogue.
 * Drops drafts / deleted products (404/410) so the homepage stops polling them.
 */
export async function resolveLiveRecentlyViewed(userId?: string): Promise<{
  stored: StoredRecentProduct[];
  live: any[];
}> {
  const stored = readRecentlyViewed(userId);
  if (stored.length === 0) return { stored: [], live: [] };

  const rows = await Promise.all(
    stored.map(async (item) => {
      try {
        const full = await productsApi.getBySlug(item.slug);
        if (!full?.id) return null;
        return {
          stored: {
            ...item,
            id: full.id,
            slug: full.slug || item.slug,
            name: full.displayName || full.name || item.name,
            price: Number(full.sellingPrice ?? item.price) || 0,
            image: full.images?.[0]?.url || item.image,
            categorySlug: full.category?.slug || item.categorySlug,
          } as StoredRecentProduct,
          live: full,
        };
      } catch (err) {
        if (isGoneStatus(err)) return null;
        // Transient network error: keep the stored card, no live product.
        return { stored: item, live: null };
      }
    }),
  );

  const kept = rows.filter(Boolean) as { stored: StoredRecentProduct; live: any | null }[];
  const nextStored = kept.map((r) => r.stored);
  writeRecentlyViewed(nextStored, userId);

  return {
    stored: nextStored,
    live: kept.map((r) => r.live).filter(Boolean),
  };
}
