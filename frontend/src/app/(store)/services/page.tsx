import type { Metadata } from 'next';
import { generatePageMetadata } from '@/lib/seo';
import Link from 'next/link';
import { ArrowRight, Wifi, Cable, Camera, Router, Headset, Wrench, Radio, Phone, MessageCircle, FileText, CalendarDays, CheckCircle2, MapPin } from 'lucide-react';
import { serviceCatalog, brand } from '@/lib/brand';
import { TrackedWhatsAppLink } from '@/components/analytics/TrackedLinks';

export const metadata: Metadata = generatePageMetadata({
  title: 'Network, Wi-Fi & CCTV Services in Cape Town',
  description:
    'Wi-Fi, network installation, structured cabling, CCTV, MikroTik, point-to-point wireless, and remote support from BretuneTech. On-site work across Cape Town and the Western Cape, with remote help nationwide.',
  path: '/services',
});

const serviceIcons = {
  'wifi-installations': Wifi,
  'network-installation': Cable,
  'cctv-setup': Camera,
  'mikrotik-configuration': Router,
  'remote-support': Headset,
  'network-troubleshooting': Wrench,
  'structured-cabling': Cable,
  'point-to-point-wireless': Radio,
} as const;

const steps = [
  { title: 'Tell us what you need', text: 'Book online, request a quote or WhatsApp us.' },
  { title: 'Site visit or photos', text: 'We check the property and the equipment needed.' },
  { title: 'Written quote', text: 'You approve the price before any work starts.' },
  { title: 'Install, test, hand over', text: 'We install, test and leave you the admin details.' },
];

export default function ServicesPage() {
  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Header band */}
      <div className="bg-gradient-to-br from-[#06264d] via-[#0a3466] to-[#003d7a] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-9 grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <nav aria-label="Breadcrumb" className="mb-2 text-xs text-blue-100/80">
              <Link href="/" className="hover:text-white">Home</Link>
              <span className="mx-1.5">/</span>
              <span className="text-white">Services</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              Network, Wi-Fi &amp; CCTV Services <span className="text-orange-400">in Cape Town</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-blue-50/90">
              We plan, install and support Wi-Fi, structured cabling, CCTV, MikroTik and point-to-point links for homes
              and businesses. On-site across Cape Town, with remote support nationwide. Fibre lines are installed and
              activated by your ISP.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/services/book"
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 px-4 py-2.5 text-sm font-semibold"
              >
                <CalendarDays className="w-4 h-4" /> Book a Visit
              </Link>
              <Link
                href="/quote"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/40 hover:bg-white/10 px-4 py-2.5 text-sm font-semibold"
              >
                <FileText className="w-4 h-4" /> Request a Quote
              </Link>
              <TrackedWhatsAppLink
                location="services_hub_header"
                href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent("Hi BretuneTech! I'd like help with an installation.")}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 hover:bg-green-500 px-4 py-2.5 text-sm font-semibold"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </TrackedWhatsAppLink>
            </div>
          </div>
          <ul className="hidden sm:grid grid-cols-2 gap-2.5 text-sm">
            {[
              ['Quote before work', 'No surprises on price'],
              ['Homes & businesses', 'From one AP to full offices'],
              ['Your gear or ours', 'Supply or reuse equipment'],
              ['Documented handover', 'Admin details and port maps'],
            ].map(([title, text]) => (
              <li key={title} className="rounded-xl border border-white/15 bg-white/5 p-3">
                <span className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {title}
                </span>
                <span className="mt-0.5 block text-xs text-blue-100/80">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Services grid */}
        <div className="flex items-end justify-between gap-3 mb-3">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900">Our services</h2>
          <Link href="/services/areas/cape-town" className="inline-flex items-center gap-1 text-sm font-semibold text-[#003d7a] hover:underline">
            <MapPin className="w-4 h-4" /> Service areas
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {serviceCatalog.map((service) => {
            const Icon = serviceIcons[service.slug as keyof typeof serviceIcons] ?? Wifi;
            return (
              <article
                key={service.slug}
                className="group flex flex-col rounded-2xl bg-white p-4 ring-1 ring-gray-200 transition hover:ring-[#003d7a]/40 hover:shadow-md"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#003d7a] text-white">
                    <Icon className="w-4.5 h-4.5" />
                  </span>
                  <h3 className="text-sm font-bold text-gray-900 leading-tight">
                    <Link href={`/services/${service.slug}`} className="hover:text-[#003d7a]">
                      {service.name}
                    </Link>
                  </h3>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed line-clamp-4 mb-2">{service.description}</p>
                <p className="text-[11px] text-gray-500 mb-3 line-clamp-2">
                  <span className="font-semibold text-gray-700">For: </span>
                  {service.audience}
                </p>
                <div className="mt-auto flex items-center gap-2 pt-2 border-t border-gray-100">
                  <Link
                    href={`/services/${service.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#003d7a] hover:underline"
                  >
                    Learn more <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href={`/services/book?service=${service.slug}`}
                    className="ml-auto inline-flex items-center gap-1 rounded-lg bg-orange-500 hover:bg-orange-400 px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    Book
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {/* How it works */}
        <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">How it works</h2>
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {steps.map((step, i) => (
            <li key={step.title} className="flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-gray-200">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#003d7a] text-xs font-bold text-white">
                {i + 1}
              </span>
              <span>
                <span className="block text-sm font-semibold text-gray-900">{step.title}</span>
                <span className="block text-xs text-gray-500">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>

        {/* CTA */}
        <div className="rounded-2xl bg-gradient-to-br from-[#06264d] to-[#003d7a] p-5 sm:p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-bold">
              <Phone className="w-5 h-5 text-orange-400" /> Need a custom network deployment?
            </h2>
            <p className="mt-1 text-sm text-blue-100">
              Tell us the site and the problem. We confirm the scope and send a written quote before work starts.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 shrink-0">
            <Link
              href="/quote"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 font-semibold text-sm"
            >
              <FileText className="w-4 h-4" /> Request a Quote
            </Link>
            <TrackedWhatsAppLink
              location="services_hub_cta"
              href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent('Hi BretuneTech! I need a custom network deployment quote.')}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 font-semibold text-sm"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp Us
            </TrackedWhatsAppLink>
          </div>
        </div>
      </div>
    </div>
  );
}
