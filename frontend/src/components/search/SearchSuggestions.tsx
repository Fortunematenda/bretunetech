'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, FileText, Loader2, Package, Search, Tag, TrendingUp, X } from 'lucide-react';
import { formatPrice } from '@/lib/utils';

export const POPULAR_SEARCHES = ['Wi-Fi router', 'Access point', 'CCTV camera', 'UPS', 'Network switch', 'Cat6 cable'];
const RECENT_KEY = 'recentSearches';
/** Keep only the newest terms; older ones fall off when a new search is saved. */
const MAX_RECENT = 5;
const MAX_TERM_LEN = 48;

function normalizeRecentTerm(term: string) {
  return term.trim().replace(/\s+/g, ' ').slice(0, MAX_TERM_LEN);
}

export function readRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const rawStored = localStorage.getItem(RECENT_KEY) || '[]';
    const parsed = JSON.parse(rawStored);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const next: string[] = [];
    for (const raw of parsed) {
      if (typeof raw !== 'string') continue;
      const term = normalizeRecentTerm(raw);
      if (!term) continue;
      const key = term.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      next.push(term);
      if (next.length >= MAX_RECENT) break;
    }
    // Persist pruned/normalized list so old long terms don't stick around.
    const normalized = JSON.stringify(next);
    if (normalized !== rawStored) {
      try {
        localStorage.setItem(RECENT_KEY, normalized);
      } catch {
        /* ignore */
      }
    }
    return next;
  } catch {
    return [];
  }
}

/** Prepend the newest term and drop anything past MAX_RECENT. Returns the updated list. */
export function saveRecentSearch(term: string): string[] {
  const q = normalizeRecentTerm(term);
  if (!q || typeof window === 'undefined') return readRecentSearches();
  try {
    const next = [q, ...readRecentSearches().filter((v) => v.toLowerCase() !== q.toLowerCase())].slice(0, MAX_RECENT);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    return next;
  } catch {
    return readRecentSearches();
  }
}

function clearRecentSearches() {
  try {
    localStorage.removeItem(RECENT_KEY);
  } catch {
    /* ignore */
  }
}

export function notFoundQuoteHref(query: string) {
  return `/quote?${new URLSearchParams({ productName: query.trim().slice(0, 200), reason: 'not-found' }).toString()}`;
}

function escapeRegExp(v: string) {
  return v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Bold the parts of the name that match the typed words. */
function Highlight({ text, query }: { text: string; query: string }) {
  const terms = query.trim().split(/\s+/).filter((t) => t.length >= 2).map(escapeRegExp);
  if (terms.length === 0) return <>{text}</>;
  const re = new RegExp(`(${terms.join('|')})`, 'ig');
  return (
    <>
      {text.split(re).map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="bg-transparent font-bold text-gray-900">{part}</mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}

function StockLabel({ status }: { status?: string }) {
  if (status === 'out_of_stock') return <span className="text-[11px] font-medium text-orange-600">On request</span>;
  if (status === 'low_stock') return <span className="text-[11px] font-medium text-amber-600">Low stock</span>;
  return <span className="text-[11px] font-medium text-emerald-600">In stock</span>;
}

type Facet = { name: string; slug: string; count: number };

function topFacets(products: any[], key: 'category' | 'brand', limit: number): Facet[] {
  const map = new Map<string, Facet>();
  for (const p of products) {
    const f = p?.[key];
    if (!f?.slug || !f?.name) continue;
    const prev = map.get(f.slug);
    map.set(f.slug, { name: f.name, slug: f.slug, count: (prev?.count ?? 0) + 1 });
  }
  return [...map.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}

interface Props {
  query: string;
  loading: boolean;
  results: any[];
  total: number | null;
  variant: 'desktop' | 'mobile';
  /** Fill the box with a term (recent / popular chips). */
  onPickTerm: (term: string) => void;
  /** Run the full search for the current query. */
  onSeeAll: () => void;
  /** Called when the shopper follows any link in the panel. */
  onNavigate: () => void;
}

export default function SearchSuggestions({ query, loading, results, total, variant, onPickTerm, onSeeAll, onNavigate }: Props) {
  const q = query.trim();
  const mobile = variant === 'mobile';
  const [recent, setRecent] = React.useState<string[]>(() => readRecentSearches());

  // Re-read whenever the empty/short-query chips panel is shown so newest is always first.
  React.useEffect(() => {
    if (q.length < 3) setRecent(readRecentSearches());
  }, [q]);

  const pickTerm = (term: string) => {
    setRecent(saveRecentSearch(term));
    onPickTerm(term);
  };

  const chip =
    'inline-flex max-w-full items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-700 hover:border-[#003d7a] hover:text-[#003d7a] transition-colors';

  const chipsBlock = (
    <div className="space-y-4">
      {recent.length > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Recent searches</p>
            <button
              type="button"
              onClick={() => { clearRecentSearches(); setRecent([]); }}
              className="text-[11px] text-gray-400 hover:text-gray-600"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recent.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => pickTerm(term)}
                title={term}
                className={chip}
              >
                <Clock className="h-3 w-3 shrink-0 text-gray-400" />
                <span className="truncate">{term}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500">Popular searches</p>
        <div className="flex flex-wrap gap-2">
          {POPULAR_SEARCHES.map((term) => (
            <button key={term} type="button" onClick={() => pickTerm(term)} className={chip}>
              <TrendingUp className="h-3 w-3 shrink-0 text-gray-400" />
              {term}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // Nothing typed yet (or too short): recent + popular.
  if (q.length < 3) {
    return (
      <div className={mobile ? 'py-1' : 'p-4'}>
        {q.length > 0 && <p className="mb-3 text-xs text-gray-400">Keep typing to see matching products…</p>}
        {chipsBlock}
      </div>
    );
  }

  if (loading && results.length === 0) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Searching…
      </div>
    );
  }

  // No results: turn it into a lead.
  if (results.length === 0) {
    return (
      <div className={mobile ? 'py-4' : 'p-5'}>
        <div className="text-center">
          <Search className="mx-auto mb-2 h-7 w-7 text-gray-300" />
          <p className="text-sm font-semibold text-gray-900">No products found for “{q}”</p>
          <p className="mt-1 text-xs text-gray-500">We source most networking, CCTV and power products. Tell us what you need.</p>
          <Link
            href={notFoundQuoteHref(q)}
            onClick={onNavigate}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
          >
            <FileText className="h-4 w-4" />
            Request a quote for “{q.length > 24 ? `${q.slice(0, 24)}…` : q}”
          </Link>
        </div>
        <div className="mt-5 border-t border-gray-100 pt-4">{chipsBlock}</div>
      </div>
    );
  }

  const categories = topFacets(results, 'category', 4);
  const brands = topFacets(results, 'brand', 4);
  // Show every suggestion the API returned; the panel scrolls when the list is long.
  const products = results;
  const count = total ?? results.length;

  const facetLink = (href: string, f: Facet, icon: React.ReactNode) => (
    <Link
      key={href}
      href={href}
      onClick={onNavigate}
      className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-[#003d7a]"
    >
      <span className="flex min-w-0 items-center gap-2">
        {icon}
        <span className="truncate">{f.name}</span>
      </span>
    </Link>
  );

  const facets = (categories.length > 0 || brands.length > 0) && (
    <div className={mobile ? 'flex gap-2 overflow-x-auto pb-3 [scrollbar-width:none]' : 'space-y-4'}>
      {mobile ? (
        <>
          {categories.map((c) => (
            <Link key={`c-${c.slug}`} href={`/products/category/${c.slug}`} onClick={onNavigate} className={`${chip} shrink-0`}>
              <Tag className="h-3 w-3 text-gray-400" />
              {c.name}
            </Link>
          ))}
          {brands.map((b) => (
            <Link key={`b-${b.slug}`} href={`/brands/${b.slug}`} onClick={onNavigate} className={`${chip} shrink-0`}>
              {b.name}
            </Link>
          ))}
        </>
      ) : (
        <>
          {categories.length > 0 && (
            <div>
              <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500">Categories</p>
              {categories.map((c) => facetLink(`/products/category/${c.slug}`, c, <Tag className="h-3.5 w-3.5 shrink-0 text-gray-400" />))}
            </div>
          )}
          {brands.length > 0 && (
            <div>
              <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500">Brands</p>
              {brands.map((b) => facetLink(`/brands/${b.slug}`, b, <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gray-300" />))}
            </div>
          )}
        </>
      )}
    </div>
  );

  const productList = (
    <div className="flex min-h-0 flex-1 flex-col">
      {!mobile && (
        <p className="mb-1 shrink-0 px-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500">Products</p>
      )}
      <div
        className={
          mobile
            ? 'overflow-hidden rounded-xl border border-gray-200 bg-white'
            : 'min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]'
        }
      >
        {products.map((product) => {
          const name = product.displayName || product.name;
          const img = product.images?.[0]?.url;
          const price = Number(product.sellingPrice || 0);
          const original = Number(product.originalPrice || 0);
          return (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              onClick={onNavigate}
              className={`flex items-center gap-3 border-b border-gray-100 last:border-0 ${mobile ? 'px-3 py-2.5 active:bg-gray-50' : 'rounded-md px-3 py-2 hover:bg-gray-50'}`}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-100 bg-white">
                {img ? <img src={img} alt="" className="h-full w-full object-contain p-0.5" /> : <Package className="h-4 w-4 text-gray-400" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[13px] leading-snug text-gray-600">
                  <Highlight text={name} query={q} />
                </p>
                <div className="mt-0.5 flex items-center gap-2">
                  <StockLabel status={product.stockStatus} />
                  {product.brand?.name && <span className="truncate text-[11px] text-gray-400">· {product.brand.name}</span>}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold text-[#003d7a]">{formatPrice(price)}</p>
                {original > price && <p className="text-[10px] text-gray-400 line-through">{formatPrice(original)}</p>}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );

  const seeAll = (
    <button
      type="button"
      onClick={onSeeAll}
      className={`flex w-full items-center justify-between gap-2 text-sm font-semibold text-[#003d7a] ${mobile ? 'mt-3 rounded-xl border border-gray-200 bg-white px-3 py-3 active:bg-blue-50' : 'border-t border-gray-100 px-4 py-3 hover:bg-blue-50'}`}
    >
      <span>See all {count} result{count === 1 ? '' : 's'} for “{q}”</span>
      <Search className="h-4 w-4" />
    </button>
  );

  if (mobile) {
    return (
      <div>
        {facets}
        {productList}
        {seeAll}
      </div>
    );
  }

  return (
    <div className="flex max-h-[min(70vh,560px)] flex-col">
      <div className="flex min-h-0 flex-1">
        {facets && (
          <div className="w-56 shrink-0 overflow-y-auto border-r border-gray-100 p-3">{facets}</div>
        )}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col p-2">{productList}</div>
      </div>
      <div className="shrink-0 bg-white">{seeAll}</div>
    </div>
  );
}
