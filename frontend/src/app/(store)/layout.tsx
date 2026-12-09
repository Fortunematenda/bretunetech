import { Suspense } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import AnnouncementBar from '@/components/layout/AnnouncementBar';
import SideAdsWrapper from '@/components/layout/SideAdsWrapper';
import WhatsAppChat from '@/components/ui/WhatsAppChat';
import { PageTracker } from '@/components/analytics/PageTracker';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import NewsletterSubscribePopup from '@/components/newsletter/NewsletterSubscribePopup';
import MiniCart from '@/components/cart/MiniCart';

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-full flex flex-col text-gray-900 relative overflow-x-hidden bg-white"
    >
      <div className="hidden md:block"><AnnouncementBar /></div>
      <Suspense fallback={<div className="h-16 border-b border-gray-100 bg-white" />}>
        <Navbar />
      </Suspense>
      <main className="flex-1 relative z-10 w-full overflow-x-hidden pb-16 md:pb-0" style={{ background: 'transparent' }}>
        <SideAdsWrapper>
          {children}
        </SideAdsWrapper>
      </main>
      {/* Footer was desktop-only, which hid newsletter subscribe on mobile */}
      <div className="pb-20 md:pb-0">
        <Footer />
      </div>
      <MobileBottomNav />
      <NewsletterSubscribePopup />
      <MiniCart />
      <WhatsAppChat />
      <PageTracker />
    </div>
  );
}
