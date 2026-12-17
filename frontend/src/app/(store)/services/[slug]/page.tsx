import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  MessageCircle,
  Phone,
  MapPin,
} from 'lucide-react';
import { brand } from '@/lib/brand';
import {
  generateBreadcrumbSchema,
  generateFAQSchema,
  generatePageMetadata,
  generateServiceSchema,
} from '@/lib/seo';
import { getAllServiceSlugs, getServiceLanding, serviceLandings } from '@/lib/service-landings';
import { withLiveCategoryLinks } from '@/lib/catalogue-data';
import { TrackedPhoneLink, TrackedWhatsAppLink } from '@/components/analytics/TrackedLinks';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return getAllServiceSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const service = getServiceLanding(slug);
  if (!service) {
    return generatePageMetadata({
      title: 'Service Not Found',
      description: 'This BretuneTech service page could not be found.',
      path: `/services/${slug}`,
      noIndex: true,
    });
  }
  return generatePageMetadata({
    title: service.title,
    description: service.metaDescription,
    path: `/services/${service.slug}`,
    keywords: service.keywords,
  });
}

export default async function ServiceLandingPage({ params }: Props) {
  const { slug } = await params;
  const service = getServiceLanding(slug);
  if (!service) notFound();

  const productLinks = await withLiveCategoryLinks(service.productLinks);
  const related = service.relatedSlugs
    .map((relatedSlug) => serviceLandings.find((s) => s.slug === relatedSlug))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const serviceSchema = generateServiceSchema({
    name: service.h1,
    description: service.metaDescription,
    slug: service.slug,
    areaServed: service.areaServed,
  });
  const faqSchema = generateFAQSchema(service.faqs);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Services', url: '/services' },
    { name: service.name, url: `/services/${service.slug}` },
  ]);

  return (
    <div className="w-full px-4 sm:px-6 py-8 max-w-3xl mx-auto">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-gray-500">
          <li>
            <Link href="/" className="hover:text-[#003d7a]">Home</Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/services" className="inline-flex items-center gap-1 hover:text-[#003d7a]">
              <ArrowLeft className="w-3.5 h-3.5" /> Services
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-gray-700">{service.name}</li>
        </ol>
      </nav>

      <p className="text-xs font-semibold uppercase tracking-wider text-[#003d7a] mb-2">
        BretuneTech Services
      </p>
      <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">{service.h1}</h1>
      <p className="text-gray-600 text-base sm:text-lg mb-6">{service.intro}</p>

      <div className="flex flex-wrap gap-2 mb-8">
        <Link
          href={`/services/book?service=${service.slug}`}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#003d7a] hover:bg-[#0056b3] text-white text-sm font-semibold rounded-xl"
        >
          <FileText className="w-4 h-4" /> Book a visit
        </Link>
        <Link
          href={`/quote?service=${service.slug}`}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-gray-300 hover:border-[#003d7a] text-gray-800 text-sm font-semibold rounded-xl"
        >
          Get a quote
        </Link>
        <TrackedWhatsAppLink
          location={`service_${service.slug}`}
          href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent(service.whatsappMessage)}`}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-green-600 hover:bg-green-500 text-white text-sm font-semibold rounded-xl"
        >
          <MessageCircle className="w-4 h-4" /> WhatsApp
        </TrackedWhatsAppLink>
        <TrackedPhoneLink
          location={`service_${service.slug}`}
          href={`tel:${brand.phone.replace(/\s/g, '')}`}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-gray-300 text-gray-700 text-sm font-semibold rounded-xl"
        >
          <Phone className="w-4 h-4" /> {brand.phone}
        </TrackedPhoneLink>
      </div>

      {service.problems && service.problems.length > 0 && (
        <section className="mb-8 rounded-2xl border border-gray-200 bg-gray-50 p-5">
          <h2 className="text-xl font-bold text-gray-900 mb-3">Problems this service solves</h2>
          <ul className="space-y-2">
            {service.problems.map((problem) => (
              <li key={problem} className="flex items-start gap-2 text-sm text-gray-600">
                <CheckCircle2 className="w-4 h-4 text-[#003d7a] shrink-0 mt-0.5" />
                {problem}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="space-y-8 mb-8">
        {service.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-xl font-bold text-gray-900 mb-2">{section.heading}</h2>
            <p className="text-gray-600 text-sm sm:text-base leading-relaxed">{section.body}</p>
          </section>
        ))}
      </div>

      {service.offerings && service.offerings.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">What&apos;s included</h2>
          <div className="space-y-3">
            {service.offerings.map((item) => (
              <div key={item.title} className="rounded-2xl border border-gray-200 bg-white p-5">
                <h3 className="text-sm font-bold text-gray-900 mb-1">{item.title}</h3>
                <p className="text-sm text-gray-600">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {service.useCases && (
        <section className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">For homes and businesses</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {(
              [
                ['Homes', service.useCases.residential],
                ['Businesses', service.useCases.business],
              ] as const
            ).map(([label, items]) => (
              <div key={label} className="rounded-2xl border border-gray-200 bg-white p-5">
                <h3 className="text-sm font-bold text-gray-900 mb-2">{label}</h3>
                <ul className="space-y-2">
                  {items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-gray-600">
                      <CheckCircle2 className="w-4 h-4 text-[#003d7a] shrink-0 mt-0.5" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {service.equipment && service.equipment.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-3">Equipment and technologies</h2>
          <ul className="flex flex-wrap gap-2">
            {service.equipment.map((item) => (
              <li
                key={item}
                className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700"
              >
                {item}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={`grid gap-4 mb-8 ${service.useCases ? '' : 'sm:grid-cols-2'}`}>
        {!service.useCases && (
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5">
          <h2 className="text-sm font-bold text-gray-900 mb-2">Who it&apos;s for</h2>
          {service.audiencePoints ? (
            <ul className="space-y-2">
              {service.audiencePoints.map((point) => (
                <li key={point} className="flex items-start gap-2 text-sm text-gray-600">
                  <CheckCircle2 className="w-4 h-4 text-[#003d7a] shrink-0 mt-0.5" />
                  {point}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-600">{service.audience}</p>
          )}
        </div>
        )}
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5">
          <h2 className="text-sm font-bold text-gray-900 mb-2">How the installation works</h2>
          {service.steps ? (
            <ol className="space-y-3">
              {service.steps.map((step, index) => (
                <li key={step.title} className="text-sm text-gray-600">
                  <span className="font-semibold text-gray-900">{index + 1}. {step.title}</span>
                  {' — '}
                  {step.description}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-gray-600">{service.process}</p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-[#003d7a]/20 bg-[#003d7a]/5 p-5 mb-8">
        <h2 className="text-sm font-bold text-gray-900 mb-2">How much does it cost?</h2>
        <p className="text-sm text-gray-600">{service.pricingNote}</p>
      </div>

      {service.disclaimer && (
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 mb-8">
          <h2 className="text-sm font-bold text-gray-900 mb-2">Important information</h2>
          <p className="text-sm text-gray-600">{service.disclaimer}</p>
        </div>
      )}

      <div className="mb-10">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Frequently asked questions</h2>
        <div className="space-y-3">
          {service.faqs.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-xl border border-gray-200 bg-white open:shadow-sm"
            >
              <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-gray-900 flex items-center justify-between gap-3">
                {faq.question}
                <CheckCircle2 className="w-4 h-4 text-[#003d7a] shrink-0 opacity-40 group-open:opacity-100" />
              </summary>
              <p className="px-4 pb-4 text-sm text-gray-600">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 p-5 mb-10">
        <div className="flex items-start gap-3">
          <MapPin className="w-5 h-5 text-[#003d7a] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-bold text-gray-900 mb-1">
              {service.coverage ? 'Service Coverage' : 'Service area'}
            </h2>
            <p className="text-sm text-gray-600 mb-2">
              {service.coverage ||
                service.serviceArea ||
                'On-site work across Cape Town and the Western Cape. Remote support nationwide.'}
            </p>
            <Link
              href="/services/areas/cape-town"
              className="text-sm font-semibold text-[#003d7a] hover:underline"
            >
              Cape Town coverage details →
            </Link>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-[#003d7a] p-6 text-white mb-10">
        <h2 className="text-lg font-bold mb-2">Request a {service.name} quote</h2>
        <p className="text-sm text-blue-100 mb-4">
          Send your suburb, the type of property and what you need. Photos help us quote accurately. We confirm the
          price before any work starts.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/quote?service=${service.slug}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-orange-500 hover:bg-orange-400 text-white text-sm font-semibold rounded-xl"
          >
            <FileText className="w-4 h-4" /> Request a quote
          </Link>
          <Link
            href={`/services/book?service=${service.slug}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white text-[#003d7a] text-sm font-semibold rounded-xl"
          >
            Book a site visit
          </Link>
          <TrackedWhatsAppLink
            location={`service_${service.slug}_footer`}
            href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent(service.whatsappMessage)}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-green-600 hover:bg-green-500 text-white text-sm font-semibold rounded-xl"
          >
            <MessageCircle className="w-4 h-4" /> WhatsApp
          </TrackedWhatsAppLink>
        </div>
      </div>

      {productLinks.length > 0 && (
        <div className="mb-10">
          <h2 className="text-lg font-bold text-gray-900 mb-3">Related products</h2>
          <ul className="space-y-2">
            {productLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-sm font-medium text-[#003d7a] hover:underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {related.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-3">Related services</h2>
          <ul className="space-y-2">
            {related.map((r) => (
              <li key={r.slug}>
                <Link
                  href={`/services/${r.slug}`}
                  className="text-sm font-medium text-[#003d7a] hover:underline"
                >
                  {r.h1}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
