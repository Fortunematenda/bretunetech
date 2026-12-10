'use client';

import Link from 'next/link';
import { Truck, Clock, Headphones, X, Phone, FileText } from 'lucide-react';
import { useState, useEffect } from 'react';
import { publicApi } from '@/lib/api';
import { isBot } from '@/lib/is-bot';
import { brand } from '@/lib/brand';
import { TrackedPhoneLink } from '@/components/analytics/TrackedLinks';
import { LinkedinIcon, FacebookIcon } from '@/components/ui/SocialIcons';

const iconMap = {
  truck: Truck,
  clock: Clock,
  headphones: Headphones,
};

export default function AnnouncementBar() {
  const [isVisible, setIsVisible] = useState(true);
  const [announcements, setAnnouncements] = useState<{ icon: string; text: string }[] | null>(null);

  useEffect(() => {
    if (isBot()) return;
    const fetchAnnouncements = async () => {
      try {
        const data = await publicApi.getAnnouncements();
        setAnnouncements(data);
      } catch {
        setAnnouncements(null);
      }
    };
    fetchAnnouncements();
  }, []);

  if (!isVisible || !announcements) return null;

  return (
    <div className="hidden md:block bg-[#002855] text-white py-2.5 px-4 relative">
      <div className="mx-auto flex w-full max-w-[1560px] items-center justify-between gap-4 px-4 text-sm sm:px-6">
        {/* Announcements + lead CTAs */}
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-6 gap-y-2 lg:gap-x-8">
          {announcements.map((item: any, idx: number) => {
            const Icon = iconMap[item.icon as keyof typeof iconMap] || Truck;
            return (
              <div key={idx} className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-orange-400" />
                <span className="font-medium">{item.text}</span>
              </div>
            );
          })}

          <TrackedPhoneLink
            location="announcement_bar"
            href={`tel:${brand.phone.replace(/\s/g, '')}`}
            className="flex items-center gap-1.5 font-semibold text-white hover:text-orange-300 whitespace-nowrap transition-colors"
            aria-label={`Call ${brand.name} on ${brand.phone}`}
            title={brand.phone}
          >
            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{brand.phone}</span>
          </TrackedPhoneLink>

          <Link
            href="/quote"
            className="inline-flex items-center gap-1.5 rounded-md bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-600 whitespace-nowrap transition-colors"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Get a Quote
          </Link>
        </div>

        {/* Social Links - Right */}
        <div className="hidden xl:flex items-center gap-4 ml-4 shrink-0">
          <span className="text-xs font-medium text-gray-300">Follow us:</span>
          <a
            href="https://www.linkedin.com/company/bretunetech"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center text-white hover:text-blue-300 transition-colors hover:scale-110 duration-300"
            title="LinkedIn"
          >
            <LinkedinIcon className="w-4 h-4" />
          </a>
          <a
            href="https://www.facebook.com/bretunetech"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center text-white hover:text-blue-300 transition-colors hover:scale-110 duration-300"
            title="Facebook"
          >
            <FacebookIcon className="w-4 h-4" />
          </a>
        </div>
      </div>
      <button
        onClick={() => setIsVisible(false)}
        className="absolute left-4 top-1/2 -translate-y-1/2 text-white/60 hover:text-white"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
