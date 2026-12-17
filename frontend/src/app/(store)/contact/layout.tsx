import type { Metadata } from 'next';
import { generatePageMetadata } from '@/lib/seo';

export const metadata: Metadata = generatePageMetadata({
  title: 'Contact BretuneTech — Cape Town Network & CCTV Support',
  description:
    'Contact BretuneTech for Wi-Fi, networking, CCTV and MikroTik quotes or support. Call, WhatsApp or send an enquiry — we serve Cape Town and businesses across South Africa.',
  path: '/contact',
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
