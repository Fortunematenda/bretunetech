'use client';
// Hydration fix: mounted state prevents pathname-dependent SSR mismatches

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Package, ShoppingCart, Users, CalendarDays,
  FileText, Settings, BarChart3, ChevronLeft, ChevronDown,
  Tags, Layers, Truck, Upload, Menu, Megaphone, LayoutGrid, MessageSquare, RotateCcw, Shield, Globe, Network, Mail,
} from 'lucide-react';

interface NavChild { href: string; label: string }
interface NavGroup {
  group?: string;
  items: {
    href?: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    children?: NavChild[];
  }[];
}

const navGroups: NavGroup[] = [
  {
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    group: 'Catalogue',
    items: [
      {
        label: 'Products', icon: Package,
        children: [
          { href: '/admin/products', label: 'All Products' },
          { href: '/admin/products/new', label: 'Add Product' },
          { href: '/admin/products/price-adjust', label: 'Bulk Price Adjust' },
          { href: '/admin/catalogue-cleanup', label: 'Catalogue Cleanup' },
        ],
      },
      { href: '/admin/categories', label: 'Categories', icon: LayoutGrid },
      { href: '/admin/shop-solutions', label: 'Shop by Solution', icon: Network },
      { href: '/admin/brands', label: 'Brands', icon: Tags },
      { href: '/admin/bundles', label: 'Bundles / Kits', icon: Layers },
      { href: '/admin/import', label: 'Import CSV', icon: Upload },
    ],
  },
  {
    group: 'Sales',
    items: [
      { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
      { href: '/admin/enquiries', label: 'Enquiries', icon: MessageSquare },
      { href: '/admin/invoices', label: 'Invoices', icon: FileText },
      { href: '/admin/returns', label: 'Returns', icon: RotateCcw },
      { href: '/admin/bookings', label: 'Service Bookings', icon: CalendarDays },
    ],
  },
  {
    group: 'People',
    items: [
      { href: '/admin/customers', label: 'Customers', icon: Users },
      { href: '/admin/suppliers', label: 'Suppliers', icon: Truck },
    ],
  },
  {
    group: 'Marketing',
    items: [
      { href: '/admin/ads', label: 'Ads & Banners', icon: Megaphone },
      { href: '/admin/marketing-ads', label: 'Marketing Ads', icon: Megaphone },
      {
        label: 'Email Campaigns', icon: Mail,
        children: [
          { href: '/admin/newsletters', label: 'Overview' },
          { href: '/admin/newsletters/campaigns', label: 'Campaigns' },
          { href: '/admin/newsletters/calendar', label: 'Calendar' },
          { href: '/admin/newsletters/monthly', label: 'Monthly Newsletters' },
          { href: '/admin/newsletters/subscribers', label: 'Subscribers' },
          { href: '/admin/newsletters/templates', label: 'Templates' },
          { href: '/admin/newsletters/automations', label: 'Automations' },
          { href: '/admin/newsletters/analytics', label: 'Analytics' },
          { href: '/admin/newsletters/settings', label: 'Settings' },
        ],
      },
      { href: '/admin/seo', label: 'SEO Center', icon: Globe },
    ],
  },
  {
    group: 'Operations',
    items: [
      { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
      { href: '/admin/hero', label: 'Hero Settings', icon: LayoutGrid },
    ],
  },
  {
    group: 'System',
    items: [
      { href: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

interface AdminSidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

function NavItem({
  item, collapsed,
}: {
  item: NavGroup['items'][0];
  collapsed: boolean;
}) {
  const Icon = item.icon;
  const hasChildren = !!item.children?.length;
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [activePath, setActivePath] = useState('');
  const pathname = usePathname();
  useEffect(() => {
    setActivePath(pathname);
    const active = hasChildren
      ? item.children!.some((c) => pathname === c.href || pathname.startsWith(c.href + '/'))
      : item.href
        ? pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href + '/'))
        : false;
    setMounted(true);
    setOpen(active);
  }, [pathname]);

  const isGroupActive = mounted
    ? (hasChildren
      ? item.children!.some((c) => activePath === c.href || activePath.startsWith(c.href + '/'))
      : item.href
        ? activePath === item.href || (item.href !== '/admin' && activePath.startsWith(item.href + '/'))
        : false)
    : false;

  if (!hasChildren) {
    return (
      <Link
        href={item.href || '/admin'}
        title={collapsed ? item.label : undefined}
        className={cn(
          'group flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150',
          isGroupActive
            ? 'bg-primary text-white shadow-lg shadow-primary/30'
            : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700',
          collapsed && 'justify-center px-2'
        )}
      >
        <Icon className="w-[18px] h-[18px] shrink-0" />
        {!collapsed && <span className="flex-1">{item.label}</span>}
        {!collapsed && item.badge && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-500 text-white">{item.badge}</span>
        )}
      </Link>
    );
  }

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        title={collapsed ? item.label : undefined}
        className={cn(
          'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150',
          isGroupActive ? 'text-primary' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700',
          collapsed && 'justify-center px-2'
        )}
      >
        <Icon className="w-[18px] h-[18px] shrink-0" />
        {!collapsed && (
          <>
            <span className="flex-1 text-left">{item.label}</span>
            <ChevronDown className={cn('w-3.5 h-3.5 transition-transform duration-200', mounted && open && 'rotate-180')} />
          </>
        )}
      </button>
      {!collapsed && mounted && open && (
        <div className="mt-1 ml-[18px] pl-4 border-l border-gray-200 dark:border-gray-700 space-y-0.5">
          {item.children!.map((child) => {
            const isActive = child.href === '/admin/newsletters'
              ? pathname === child.href
              : pathname === child.href || pathname.startsWith(child.href + '/');
            return (
              <Link
                key={child.href}
                href={child.href}
                className={cn(
                  'block px-3 py-1.5 rounded-lg text-sm transition-all duration-150',
                  isActive
                    ? 'text-primary bg-primary/5 dark:bg-primary/20 font-medium'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700'
                )}
              >
                {child.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminSidebar({ collapsed = false, onToggle }: AdminSidebarProps) {
  return (
    <aside
      className={cn(
        'fixed top-0 left-0 h-screen bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col transition-all duration-300 z-40',
        collapsed ? 'w-[60px]' : 'w-[240px]'
      )}
    >
      {/* Logo */}
      <div className={cn(
        'flex items-center h-16 border-b border-gray-200 dark:border-gray-700 shrink-0',
        collapsed ? 'justify-center px-2' : 'px-5 gap-3'
      )}>
        {!collapsed && <img src="/assets/logo/logo-no-bac.png" alt="BretuneTech Logo" className="h-8 w-auto shrink-0" />}
        <button
          onClick={onToggle}
          className={cn(
            'p-1 rounded-md text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shrink-0',
            collapsed ? 'mx-auto' : 'ml-auto'
          )}
        >
          <Menu className="w-4 h-4" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-5" suppressHydrationWarning>
        {navGroups.map((group, gi) => (
          <div key={gi}>
            {group.group && !collapsed && (
              <p className="px-3 mb-1.5 text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                {group.group}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavItem key={item.label} item={item} collapsed={collapsed} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className={cn('shrink-0 border-t border-gray-200 dark:border-gray-700 px-3 py-3', collapsed && 'px-2')}>
        {!collapsed ? (
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0">
              <span className="text-white text-xs font-bold">A</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-700 dark:text-gray-200 truncate">Administrator</p>
              <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">v1.0.0</p>
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center">
              <span className="text-white text-xs font-bold">A</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
