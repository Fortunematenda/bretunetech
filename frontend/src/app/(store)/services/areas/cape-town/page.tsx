import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin, MessageCircle, FileText, Phone } from 'lucide-react';
import { brand } from '@/lib/brand';
import { generateBreadcrumbSchema, generateFAQSchema, generatePageMetadata } from '@/lib/seo';
import { serviceLandings } from '@/lib/service-landings';
import { TrackedPhoneLink, TrackedWhatsAppLink } from '@/components/analytics/TrackedLinks';

export const metadata: Metadata = generatePageMetadata({
  title: 'Network, Wi-Fi & CCTV Installers in Cape Town',
  description:
    'On-site Wi-Fi, network cabling, network installation and CCTV across Cape Town and the Southern Peninsula, including Fish Hoek, Noordhoek and Kommetjie. Products delivered nationwide.',
  path: '/services/areas/cape-town',
});

const areaGroups: { name: string; areas: string[] }[] = [
  {
    name: 'Southern Peninsula',
    areas: ['Fish Hoek', 'Sun Valley', 'Ocean View', 'Noordhoek', 'Kommetjie', 'Simon’s Town', 'Muizenberg'],
  },
  {
    name: 'Southern Suburbs',
    areas: ['Kirstenhof', 'Tokai', 'Claremont', 'Rondebosch', 'Wynberg'],
  },
  {
    name: 'Wider Cape Town (by arrangement)',
    areas: [
      'Cape Town CBD',
      'Sea Point & Atlantic Seaboard',
      'Century City',
      'Northern Suburbs (Bellville, Durbanville, Brackenfell)',
      'Industrial nodes (Epping, Montague Gardens, Airport Industria)',
      'Stellenbosch & Somerset West',
    ],
  },
];

const faqs = [
  {
    question: 'Which areas do you cover for on-site installations?',
    answer:
      'Most of our on-site work is in the Southern Peninsula (Fish Hoek, Sun Valley, Ocean View, Noordhoek, Kommetjie, Simon’s Town, Muizenberg) and the Southern Suburbs. We also work across the rest of Cape Town by arrangement, with any travel cost shown in the quote.',
  },
  {
    question: 'Do you have a shop I can visit?',
    answer:
      'No. BretuneTech is a service-area business and online store, so there is no walk-in shop. Book a site visit or order online and we deliver.',
  },
  {
    question: 'Can I order products if I am outside Cape Town?',
    answer:
      'Yes. Products from our online store are delivered across South Africa. On-site installation is limited to the Cape Town area.',
  },
  {
    question: 'Do you offer support outside Cape Town?',
    answer:
      'Where equipment can be reached remotely, we can help with configuration and troubleshooting anywhere in South Africa. Faults that need hands on site are limited to the Cape Town area.',
  },
];

export default function CapeTownServiceAreaPage() {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Services', url: '/services' },
    { name: 'Cape Town', url: '/services/areas/cape-town' },
  ]);

  return (
    <div className="w-full px-4 sm:px-6 py-8 max-w-3xl mx-auto">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(generateFAQSchema(faqs)) }}
      />

      <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#003d7a]/10 border border-[#003d7a]/20 rounded-full text-sm text-[#003d7a] font-semibold mb-4">
        <MapPin className="w-4 h-4" /> Service area
      </div>
      <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
        Network, Wi-Fi &amp; CCTV Installation in Cape Town
      </h1>
      <p className="text-gray-600 text-base sm:text-lg mb-8">
        BretuneTech is based in {brand.location} and installs networks, Wi-Fi and CCTV on site across Cape Town,
        with most of our work in the Southern Peninsula and Southern Suburbs.
      </p>

      <section className="mb-10">
        <h2 className="text-xl font-bold text-gray-900 mb-3">What we offer, and where</h2>
        <div className="grid sm:grid-cols-3 gap-3 text-sm">
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <h3 className="font-bold text-gray-900 mb-1">On-site installation</h3>
            <p className="text-gray-600">Wi-Fi, cabling, network installation and CCTV in Cape Town, mainly the Southern Peninsula and Southern Suburbs.</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <h3 className="font-bold text-gray-900 mb-1">Nationwide delivery</h3>
            <p className="text-gray-600">Networking, Wi-Fi and CCTV products from our online store, delivered across South Africa.</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <h3 className="font-bold text-gray-900 mb-1">Remote support</h3>
            <p className="text-gray-600">Configuration and troubleshooting anywhere in South Africa when the equipment can be reached remotely.</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-gray-600">
          We do not have a walk-in shop. Contact us by phone, email or WhatsApp to book a site visit. Larger projects are
          scheduled after a written scope and quote.
        </p>
      </section>

      <section className="mb-10">
        <h2 className="text-xl font-bold text-gray-900 mb-3">Areas we serve</h2>
        <div className="space-y-4">
          {areaGroups.map((group) => (
            <div key={group.name}>
              <h3 className="text-sm font-bold text-gray-900 mb-2">{group.name}</h3>
              <ul className="flex flex-wrap gap-2">
                {group.areas.map((name) => (
                  <li
                    key={name}
                    className="flex items-center gap-1.5 text-sm text-gray-700 rounded-lg border border-gray-200 bg-white px-3 py-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#003d7a] shrink-0" />
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-3">
          Outside these areas we still quote, and any travel cost is shown before you accept.
        </p>
      </section>

      <section className="mb-10">
        <h2 className="text-xl font-bold text-gray-900 mb-3">Services available on-site</h2>
        <ul className="space-y-2">
          {serviceLandings.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/services/${s.slug}`}
                className="text-sm font-medium text-[#003d7a] hover:underline"
              >
                {s.h1}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-10">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Frequently asked questions</h2>
        <div className="space-y-3">
          {faqs.map((faq) => (
            <details key={faq.question} className="rounded-xl border border-gray-200 bg-white">
              <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-gray-900">{faq.question}</summary>
              <p className="px-4 pb-4 text-sm text-gray-600">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="rounded-2xl bg-[#003d7a] p-6 text-white">
        <h2 className="text-lg font-bold mb-2">Book a Cape Town visit</h2>
        <p className="text-sm text-blue-100 mb-4">
          Tell us your suburb, site type, and what is broken or missing — we will confirm timing before we travel.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/services/book"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white text-[#003d7a] text-sm font-semibold rounded-xl"
          >
            <FileText className="w-4 h-4" /> Book a service
          </Link>
          <Link
            href="/quote"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-orange-500 hover:bg-orange-400 text-white text-sm font-semibold rounded-xl"
          >
            Request a quote
          </Link>
          <TrackedWhatsAppLink
            location="service_area_cape_town"
            href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent('Hi BretuneTech! I need a Cape Town site visit.')}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-green-600 hover:bg-green-500 text-white text-sm font-semibold rounded-xl"
          >
            <MessageCircle className="w-4 h-4" /> WhatsApp
          </TrackedWhatsAppLink>
          <TrackedPhoneLink
            location="service_area_cape_town"
            href={`tel:${brand.phone.replace(/\s/g, '')}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-white/40 text-white text-sm font-semibold rounded-xl"
          >
            <Phone className="w-4 h-4" /> {brand.phone}
          </TrackedPhoneLink>
        </div>
      </div>
    </div>
  );
}
