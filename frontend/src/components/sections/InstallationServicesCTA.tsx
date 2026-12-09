'use client';

import React from 'react';
import Link from 'next/link';
import { Wrench, Check, MessageCircle, Phone, ArrowRight } from 'lucide-react';
import { brand } from '@/lib/brand';
import { TrackedPhoneLink, TrackedWhatsAppLink } from '@/components/analytics/TrackedLinks';

const services = [
  'Network installation & configuration',
  'CCTV system setup & commissioning',
  'Wi-Fi coverage surveys & deployment',
  'Structured cabling & network points',
  'UPS & backup power installation',
  'On-site technical support',
];

const InstallationServicesCTA = () => {
  return (
    <section className="px-4 sm:px-6 lg:px-8 py-10">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl bg-gradient-to-br from-[#003d7a] to-[#0055a4] px-6 py-10 sm:px-10 lg:px-12">
        {/* soft glow, purely decorative */}
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />

        <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" /> Installation services
            </div>
            <h2 className="mb-3 text-3xl font-bold leading-tight text-white">Need it installed?</h2>
            <p className="mb-6 max-w-xl text-base leading-relaxed text-blue-100">
              We supply, install and configure networks, Wi-Fi and CCTV on site in Cape Town and the Western Cape,
              with remote support nationwide. You get a written quote before any work starts.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/quote"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-[#003d7a] transition-colors hover:bg-blue-50"
              >
                Get a free quote <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <TrackedWhatsAppLink
                location="home_installation_cta"
                href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent('Hi BretuneTech! I need professional installation.')}`}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-600"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp us
              </TrackedWhatsAppLink>
              <TrackedPhoneLink
                location="home_installation_cta"
                href={`tel:${brand.phone.replace(/\s/g, '')}`}
                className="inline-flex items-center gap-2 px-2 py-3 text-sm font-semibold text-white/90 hover:text-white"
              >
                <Phone className="h-4 w-4" aria-hidden="true" /> {brand.phone}
              </TrackedPhoneLink>
            </div>
          </div>

          <ul className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-xl border border-white/15 bg-white/5 p-6 sm:grid-cols-2">
            {services.map((service) => (
              <li key={service} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-400/20">
                  <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                </span>
                <span className="text-sm leading-snug text-white/90">{service}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default InstallationServicesCTA;
