'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  X, Search, Star, Package, Tag, LogOut,
  Wifi, Laptop, Camera, Printer, Zap, Headphones, Network, Gamepad2,
  ChevronRight, ChevronDown, User, Wrench, FileText, Truck, Phone, MessageCircle,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { fetchShopSolutions, type ShopSolutionItem } from '@/lib/solutions';
import { hasRealBrandLogo, resolveBrandLogo } from '@/lib/brand-logos';
import { brand as site } from '@/lib/brand';
import { TrackedPhoneLink, TrackedWhatsAppLink } from '@/components/analytics/TrackedLinks';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type NavDrawerCategory = {
  id?: string;
  name: string;
  slug: string;
  _count?: { products?: number };
  subcategories?: { name: string; slug: string }[];
};

export type NavDrawerBrand = {
  id?: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  onLoginClick: () => void;
  categories: NavDrawerCategory[];
  brands: NavDrawerBrand[];
  /** When true, drawer is available on all breakpoints (desktop All menu). */
  desktop?: boolean;
};

const JUNK_CATEGORY_RE =
  /^(material|brand name|camera form factor|warranty)|recycled|post.?consumer|water.?repellent|oceancycle|specifically r:pet/i;

function isShopableCategory(name: string, slug: string): boolean {
  const n = (name || '').trim();
  const s = (slug || '').trim().toLowerCase();
  if (!n || !s) return false;
  if (n.length > 42) return false;
  if (JUNK_CATEGORY_RE.test(n) || JUNK_CATEGORY_RE.test(s)) return false;
  if (s === 'general') return false;
  return true;
}

function departmentIcon(key: string) {
  const k = key.toLowerCase();
  if (k.includes('network') || k.includes('wifi') || k === 'networking') return Wifi;
  if (k.includes('computer') || k.includes('laptop') || k.includes('desktop')) return Laptop;
  if (k.includes('cctv') || k.includes('camera') || k.includes('security')) return Camera;
  if (k.includes('print') || k.includes('office')) return Printer;
  if (k.includes('power') || k.includes('ups') || k.includes('backup') || k.includes('solar')) return Zap;
  if (k.includes('accessor') || k.includes('headphone') || k.includes('audio')) return Headphones;
  if (k.includes('wireless') || k.includes('antenna') || k.includes('bridge')) return Network;
  if (k.includes('gaming') || k.includes('game')) return Gamepad2;
  return Package;
}

function roleLabel(role?: string) {
  if (!role) return null;
  if (role === 'SUPER_ADMIN' || role === 'ADMIN') return 'Administrator';
  if (role === 'CUSTOMER') return 'Customer';
  return role.replace(/_/g, ' ');
}

export default function NavDrawer({
  open,
  onClose,
  onLoginClick,
  categories,
  brands,
  desktop = false,
}: Props) {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [menuQuery, setMenuQuery] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [shopSolutions, setShopSolutions] = useState<ShopSolutionItem[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  const handleClose = useCallback(() => {
    setMenuQuery('');
    onClose();
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    fetchShopSolutions().then((data) => {
      if (!cancelled) setShopSolutions(data.items);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, handleClose]);

  const departments = useMemo(() => {
    const fromApi = categories
      .filter((c) => isShopableCategory(c.name, c.slug))
      .map((c) => ({
        key: c.slug,
        name: c.name,
        href: `/products/category/${encodeURIComponent(c.slug)}`,
        count: typeof c._count?.products === 'number' ? c._count.products : undefined,
        subs: (c.subcategories || []).filter((sc) => isShopableCategory(sc.name, sc.slug)).slice(0, 12),
      }));

    if (fromApi.length >= 4) return fromApi.slice(0, 10);

    // Existing shop-by-solution nav (real routes) — never invent counts.
    return shopSolutions.map((s) => ({
      key: s.slug,
      name: s.title,
      href: `/products/category/${encodeURIComponent(s.slug)}`,
      count: undefined as number | undefined,
      subs: [] as { name: string; slug: string }[],
    }));
  }, [categories, shopSolutions]);

  const topBrands = useMemo(
    // Only brands with a real logo; text placeholders look broken in a logo grid.
    () => (Array.isArray(brands) ? brands.filter((b) => b?.slug && b?.name && hasRealBrandLogo(b)).slice(0, 8) : []),
    [brands]
  );

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = menuQuery.trim();
    if (!term) return;
    handleClose();
    router.push(`/products?search=${encodeURIComponent(term)}`);
  };

  const quickLinks = [
    { href: '/products?discount=true', label: 'Deals', icon: Tag },
    { href: '/best-sellers', label: 'Best Sellers', icon: Star },
    { href: '/new-arrivals', label: 'New', icon: Package },
  ];

  const serviceLinks = [
    { href: '/services', label: 'Installation services', sub: 'Wi-Fi, networking, CCTV', icon: Wrench },
    { href: '/quote', label: 'Get a quote', sub: 'Written quote, no obligation', icon: FileText },
    { href: '/account/orders', label: 'Track my order', sub: 'Status and delivery', icon: Truck },
  ];

  const sectionTitle = 'mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500';

  const handleLogout = () => {
    logout();
    handleClose();
    router.push('/');
  };

  const accountHref =
    user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' ? '/admin' : '/account/profile';
  const displayName = user?.firstName?.trim() || user?.email?.split('@')[0] || 'there';
  const initial = (displayName.charAt(0) || 'U').toUpperCase();
  const role = roleLabel(user?.role);

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-[1100] bg-black/50 transition-opacity duration-300',
          desktop ? '' : 'md:hidden',
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        onClick={handleClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={cn(
          'fixed top-0 left-0 z-[1200] flex h-full flex-col',
          'w-[88vw] max-w-[390px] border-r border-slate-200 bg-white p-0 shadow-2xl',
          'transition-transform duration-300 ease-in-out',
          desktop ? '' : 'md:hidden',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* 1. User profile header */}
        <div className="shrink-0 border-b border-slate-100 px-4 pb-4 pt-4">
          <div className="flex items-start gap-3">
            {user ? (
              <Link
                href={accountHref}
                onClick={handleClose}
                className="flex min-w-0 flex-1 items-center gap-3"
              >
                <div className="relative shrink-0">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#003d7a] text-sm font-bold text-white">
                    {initial}
                  </div>
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">Welcome back,</p>
                  <p className="truncate text-base font-bold text-slate-900">{displayName}</p>
                  <p className="text-xs font-medium text-[#003d7a]">{role === 'Administrator' ? 'Admin dashboard' : 'My account & orders'} ›</p>
                </div>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onLoginClick();
                }}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <User className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">Welcome</p>
                  <p className="text-base font-bold text-slate-900">Sign in</p>
                  <p className="text-xs text-slate-500">Account &amp; orders</p>
                </div>
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close menu"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
          {/* Product search */}
          <form onSubmit={submitSearch} className="relative mt-4" role="search">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              ref={searchRef}
              type="search"
              enterKeyHint="search"
              value={menuQuery}
              onChange={(e) => setMenuQuery(e.target.value)}
              placeholder="Search products..."
              className="h-10 rounded-full border-slate-200 bg-slate-50 pl-9 text-sm"
              aria-label="Search products"
            />
          </form>

          {/* Quick links */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            {quickLinks.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={handleClose}
                className="flex items-center justify-center gap-1.5 rounded-full border border-slate-200 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#003d7a]/40 hover:bg-slate-50"
              >
                <Icon className="h-3.5 w-3.5 text-[#003d7a]" />
                {label}
              </Link>
            ))}
          </div>

          {/* Departments */}
          {departments.length > 0 && (
            <section className="mt-6">
              <p className={sectionTitle}>Shop by department</p>
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {departments.map((dept) => {
                  const Icon = departmentIcon(dept.key);
                  const isOpen = expanded === dept.key;
                  return (
                    <li key={dept.key}>
                      <div className="flex items-center">
                        <Link
                          href={dept.href}
                          onClick={handleClose}
                          className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-sm font-medium text-slate-800 hover:bg-slate-50"
                        >
                          <Icon className="h-4 w-4 shrink-0 text-[#003d7a]" />
                          <span className="truncate">{dept.name}</span>
                        </Link>
                        {dept.subs.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setExpanded(isOpen ? null : dept.key)}
                            aria-expanded={isOpen}
                            aria-label={`${isOpen ? 'Hide' : 'Show'} ${dept.name} subcategories`}
                            className="px-3 py-3 text-slate-400 hover:text-slate-700"
                          >
                            <ChevronDown className={cn('h-4 w-4 transition-transform', isOpen && 'rotate-180')} />
                          </button>
                        ) : (
                          <ChevronRight className="mr-3 h-4 w-4 text-slate-300" />
                        )}
                      </div>
                      {isOpen && (
                        <ul className="bg-slate-50 px-3 py-1.5">
                          {dept.subs.map((sc) => (
                            <li key={sc.slug}>
                              <Link
                                href={`/products/category/${encodeURIComponent(sc.slug)}`}
                                onClick={handleClose}
                                className="block rounded-lg px-7 py-2 text-[13px] text-slate-600 hover:text-[#003d7a]"
                              >
                                {sc.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
              <Link
                href="/products"
                onClick={handleClose}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#003d7a] hover:underline"
              >
                All products
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          )}

          {/* Services & quotes */}
          <section className="mt-6">
            <p className={sectionTitle}>Services &amp; quotes</p>
            <ul className="space-y-1">
              {serviceLinks.map(({ href, label, sub, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={handleClose}
                    className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-slate-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-800">{label}</span>
                      <span className="block text-[11px] text-slate-500">{sub}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* Top brands (real logos only) */}
          {topBrands.length > 0 && (
            <section className="mt-6">
              <p className={sectionTitle}>Top brands</p>
              <div className="grid grid-cols-4 gap-2">
                {topBrands.map((b) => (
                  <Link
                    key={b.slug}
                    href={`/brands/${encodeURIComponent(b.slug)}`}
                    onClick={handleClose}
                    className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-2 transition-colors hover:border-[#003d7a]/40"
                    title={b.name}
                    aria-label={b.name}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={resolveBrandLogo(b)!} alt="" className="max-h-6 max-w-full object-contain" />
                  </Link>
                ))}
              </div>
              <Link
                href="/brands"
                onClick={handleClose}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#003d7a] hover:underline"
              >
                View all brands
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          )}

          {/* Sign out / sign in */}
          <div className="mt-6 border-t border-slate-100 pt-3">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onLoginClick();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-sm font-semibold text-[#003d7a] transition-colors hover:bg-blue-50"
              >
                <User className="h-4 w-4" />
                Sign in / Register
              </button>
            )}
          </div>
        </div>

        {/* Pinned contact actions */}
        <div className="shrink-0 grid grid-cols-2 gap-2 border-t border-slate-100 bg-white px-4 py-3">
          <TrackedWhatsAppLink
            location="nav_drawer"
            href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent('Hi BretuneTech! I have a question.')}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp us
          </TrackedWhatsAppLink>
          <TrackedPhoneLink
            location="nav_drawer"
            href={`tel:${site.phone.replace(/\s/g, '')}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Phone className="h-4 w-4" />
            Call us
          </TrackedPhoneLink>
        </div>
      </aside>
    </>
  );
}
