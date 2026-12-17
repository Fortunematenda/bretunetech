'use client';

import React from 'react';
import Link from 'next/link';
import BrandLogos from '@/components/ads/BrandLogos';
import DailyDeals from '@/components/sections/DailyDeals';
import { toProductCardProduct } from '@/components/ui/EnhancedProductCard';
import HomePromoBanner from '@/components/home/HomePromoBanner';
import RecentlyViewed from '@/components/sections/RecentlyViewed';
import HomeRails from '@/components/home/HomeRails';
import PromoTiles from '@/components/home/PromoTiles';
import MobileHomePage from '@/components/sections/MobileHomePage';
import ShopBySolution from '@/components/sections/ShopBySolution';
import { HomeCategoryGrid, HomeHero, HomeInstallationServices } from '@/components/home/HomeHero';
import ProjectPriceWizard from '@/components/leads/ProjectPriceWizard';

const categoryIcons: Record<string, string> = {
  'computers-laptops': '💻', 'laptops': '💻', 'desktop-pcs': '🖥️', 'mini-pcs': '🖥️', 'all-in-one-pcs': '🖥️',
  'computer-components': '🔧', 'motherboards': '🔧', 'processors-cpus': '⚡', 'graphics-cards-gpus': '🎮', 'ram': '💾', 'power-supplies-psus': '🔌', 'pc-cases': '📦', 'cooling': '❄️', 'fans': '💨', 'thermal-paste': '🧴',
  'storage-memory': '💾', 'ssds': '💾', 'hard-drives': '💿', 'external-storage': '📀', 'usb-flash-drives': '🔌', 'memory-cards': '💳', 'nas-storage': '🖥️',
  'networking': '🌐', 'routers': '📶', 'mesh-wifi-systems': '📶', 'access-points': '📡', 'network-switches': '🔌', 'network-cables': '🔗', 'fibre-equipment': '🌐', 'network-cabinets': '🗄️', 'poe-equipment': '⚡',
  'cctv-security': '📷', 'cctv-cameras': '📷', 'nvrs-dvrs': '📼', 'video-doorbells': '🔔', 'access-control': '🔑', 'alarm-systems': '🚨', 'intercom-systems': '📞',
  'power-backup': '⚡', 'ups-systems': '🔋', 'inverters': '⚡', 'batteries': '🔋', 'surge-protectors': '🔌', 'solar-accessories': '☀️', 'power-distribution-units': '🔌',
  'wireless-solutions': '📡', 'outdoor-wireless': '📡', 'point-to-point-links': '📡', 'wifi-extenders': '📶', 'wireless-bridges': '🌉', 'antennas': '📡',
  'printers-office': '🖨️', 'printers': '🖨️', 'scanners': '📷', 'ink': '🖊️', 'toners': '🖊️', 'label-printers': '🏷️', 'office-equipment': '📎',
  'peripherals': '⌨️', 'monitors': '🖥️', 'keyboards': '⌨️', 'mice': '🖱️', 'webcams': '📷', 'speakers': '🔊', 'headsets': '🎧', 'docking-stations': '🔌',
  'gaming': '🎮', 'gaming-keyboards': '⌨️', 'gaming-mice': '🖱️', 'gaming-monitors': '🖥️', 'gaming-chairs': '🪑', 'gaming-accessories': '🎮',
  'mobile-smart-devices': '📱', 'smartphones': '📱', 'tablets': '📱', 'smart-watches': '⌚', 'smart-home': '🏠', 'charging-accessories': '🔌',
  'accessories': '🔌', 'hdmi-cables': '🔗', 'displayport-cables': '🔗', 'usb-cables': '🔌', 'adapters': '🔌', 'chargers': '🔋', 'mounts': '📎', 'toolkits': '🧰',
};

function getCategoryIcon(slug: string, name: string): string {
  const lowerSlug = slug.toLowerCase();
  if (categoryIcons[lowerSlug]) return categoryIcons[lowerSlug];
  const lowerName = name.toLowerCase();
  if (lowerName.includes('network')) return '🌐';
  if (lowerName.includes('wifi') || lowerName.includes('router')) return '📶';
  if (lowerName.includes('mesh')) return '🔗';
  if (lowerName.includes('cctv') || lowerName.includes('camera')) return '📷';
  if (lowerName.includes('poe') || lowerName.includes('switch')) return '🔌';
  if (lowerName.includes('cable') || lowerName.includes('accessor')) return '🔗';
  if (lowerName.includes('software') || lowerName.includes('service')) return '💻';
  if (lowerName.includes('power')) return '⚡';
  return '📦';
}
interface Category { id: string; name: string; slug: string; imageUrl?: string; children?: Category[]; }
interface Brand { id: string; name: string; slug: string; }
interface FeaturedProduct {
  id: string; slug: string; name: string; price: number;
  originalPrice?: number; image: string; badge?: string;
  stock: 'in' | 'low' | 'out'; rating?: number; shipsToday?: boolean; shippingDays?: number;
}

interface Props {
  categories: Category[];
  brands: Brand[];
  featuredProducts: FeaturedProduct[];
}

export default function HomeClient({ categories, brands, featuredProducts }: Props) {
  return (
    <div className="min-h-screen">
      {/* Brand logo carousel directly under the main navigation (desktop). */}
      <div className="hidden md:block bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto">
          <h2 className="sr-only">Featured brands</h2>
          <BrandLogos />
        </div>
      </div>

      {/* Shared by mobile and desktop: hero (the page's single H1) and category shortcuts. */}
      <HomeHero />
      <HomeCategoryGrid />

      {/* ── Mobile Layout ── */}
      <div className="md:hidden">
        <MobileHomePage categories={categories} brands={brands} featuredProducts={featuredProducts} />
      </div>

      {/* ── Desktop Layout ── */}
      <div className="hidden md:block">
        {/* Admin home-page banners (Admin → Ads) still show when configured. */}
        <HomePromoBanner fallback={null} />

        <RecentlyViewed />

        <HomeRails
          categories={categories as any}
          featured={featuredProducts.map(toProductCardProduct)}
          middle={<PromoTiles />}
          after={<DailyDeals />}
        />

        <ProjectPriceWizard className="py-8" />
        <ShopBySolution />
      </div>

      <HomeInstallationServices />
    </div>
  );
}
