'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Wifi,
  Cable,
  Camera,
  Router,
  Headset,
  Wrench,
  Radio,
  MessageCircle,
  Send,
  CheckCircle,
  Loader2,
  Zap,
  Shield,
  Phone,
  Package,
  CalendarDays,
  CheckCircle2,
  type LucideIcon,
} from 'lucide-react';
import { brand, resolveServiceSlug, serviceCatalog } from '@/lib/brand';
import { trackGenerateLead, trackPhoneClick, trackWhatsAppClick } from '@/lib/analytics';
import { useForm, zodResolver, z } from '@/lib/form';
import { appToast } from '@/lib/toast';
import { TrackedWhatsAppLink } from '@/components/analytics/TrackedLinks';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

const serviceIcons: Record<string, LucideIcon> = {
  'wifi-installations': Wifi,
  'network-installation': Cable,
  'cctv-setup': Camera,
  'mikrotik-configuration': Router,
  'remote-support': Headset,
  'network-troubleshooting': Wrench,
  'structured-cabling': Cable,
  'point-to-point-wireless': Radio,
};

const serviceWhatsApp: Record<string, string> = {
  'wifi-installations': "Hi BretuneTech! I'd like a quote for a Wi-Fi installation.",
  'network-installation': "Hi BretuneTech! I'd like a quote for network installation and structured cabling.",
  'cctv-setup': "Hi BretuneTech! I'd like a quote for a CCTV setup.",
  'mikrotik-configuration': "Hi BretuneTech! I'd like a quote for MikroTik configuration.",
  'remote-support': "Hi BretuneTech! I need remote support assistance.",
  'network-troubleshooting': "Hi BretuneTech! I need network support in Cape Town.",
  'structured-cabling': "Hi BretuneTech! I'd like a quote for structured cabling in Cape Town.",
  'point-to-point-wireless': "Hi BretuneTech! I'd like a quote for a point-to-point wireless link.",
};

const budgetOptions = [
  'Under R5,000',
  'R5,000 – R15,000',
  'R15,000 – R50,000',
  'R50,000 – R100,000',
  'R100,000+',
  'Not sure yet',
];

const urgencyOptions = [
  'ASAP (within a week)',
  'Within a month',
  '1–3 months',
  'Just planning ahead',
];

const quoteSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name'),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().optional(),
  company: z.string().trim().optional(),
  budget: z.string().optional(),
  urgency: z.string().optional(),
  message: z.string().trim().min(10, 'Please provide a bit more detail (10+ characters)'),
});

type QuoteFormValues = z.infer<typeof quoteSchema>;

const inputCls =
  'h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#003d7a] focus:outline-none focus:ring-2 focus:ring-[#003d7a]/15';
const labelCls = 'mb-1.5 block text-xs font-semibold text-gray-700';
const selectCls =
  'h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 focus:border-[#003d7a] focus:outline-none focus:ring-2 focus:ring-[#003d7a]/15';

function QuotePageContent() {
  const searchParams = useSearchParams();
  const requested = resolveServiceSlug(searchParams.get('service') || '');
  const productSlug = (searchParams.get('product') || '').slice(0, 200);
  const productName = (searchParams.get('productName') || '').slice(0, 200);
  const productSku = (searchParams.get('sku') || '').slice(0, 80);
  const productQty = Math.max(1, Math.min(9999, Number(searchParams.get('qty')) || 1));
  const isOutOfStockRequest = searchParams.get('reason') === 'out-of-stock';
  const isSourcingRequest = searchParams.get('reason') === 'not-found' && !!productName && !productSlug;
  const isProductQuote = !!productName && (!!productSlug || isSourcingRequest);
  const productLabel = isProductQuote
    ? `${isSourcingRequest ? 'Sourcing request' : isOutOfStockRequest ? 'Out-of-stock request' : 'Product quote'}: ${productName}${productSku ? ` (SKU ${productSku})` : ''}`
    : '';
  const [serviceError, setServiceError] = useState(false);
  const [selectedService, setSelectedService] = useState(
    serviceCatalog.some((s) => s.slug === requested) ? requested : '',
  );
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedName, setSubmittedName] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<QuoteFormValues>({
    resolver: zodResolver(quoteSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      company: '',
      budget: '',
      urgency: '',
      message: isProductQuote
        ? isSourcingRequest
          ? `I'm looking for "${productName}". Quantity: ${productQty}. Please let me know if you can supply it.`
          : isOutOfStockRequest
            ? `I'd like to order ${productName}. Quantity: ${productQty}. Please let me know the price and lead time.`
            : `I'd like a quote for ${productName}. Quantity: ${productQty}. Delivery to: `
        : '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (!selectedService && !isProductQuote) {
      setServiceError(true);
      appToast.error('Please select a service.');
      return;
    }

    const serviceLabel = selectedService
      ? serviceCatalog.find((s) => s.slug === selectedService)?.name || selectedService
      : productLabel;
    const productLine = isProductQuote
      ? isSourcingRequest
        ? `Looking for (no search results): ${productName}\nQuantity: ${productQty}\n`
        : `Product: ${productName}${productSku ? ` (SKU ${productSku})` : ''}\nLink: ${brand.website}/products/${productSlug}\nQuantity: ${productQty}\n`
      : '';
    const message = `${productLine}Service: ${serviceLabel}\nBudget: ${values.budget || 'Not specified'}\nUrgency: ${values.urgency || 'Not specified'}\n\n${values.message}`;

    try {
      const res = await fetch(`${API_URL}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          phone: values.phone,
          company: values.company,
          service: serviceLabel,
          budget: values.budget || undefined,
          urgency: values.urgency || undefined,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || 'Failed to submit');

      setSubmittedName(values.name);
      setSubmittedEmail(values.email);
      setIsSuccess(true);
      trackGenerateLead(
        isProductQuote
          ? isSourcingRequest
            ? 'quote_sourcing'
            : isOutOfStockRequest
              ? 'quote_out_of_stock'
              : 'quote_product'
          : 'quote',
      );
      appToast.success('Quote request sent');
      reset();
    } catch (err: unknown) {
      const messageText = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      appToast.error(messageText);
    }
  });

  const waLink = (slug: string) =>
    `https://wa.me/${brand.whatsapp}?text=${encodeURIComponent(serviceWhatsApp[slug] || "Hi BretuneTech! I'd like to get a quote.")}`;

  if (isSuccess) {
    return (
      <div className="bg-gray-50 min-h-screen">
        <div className="bg-gradient-to-br from-[#06264d] via-[#0a3466] to-[#003d7a] text-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-9">
            <nav aria-label="Breadcrumb" className="mb-2 text-xs text-blue-100/80">
              <Link href="/" className="hover:text-white">Home</Link>
              <span className="mx-1.5">/</span>
              <Link href="/quote" className="hover:text-white">Get a Quote</Link>
              <span className="mx-1.5">/</span>
              <span className="text-white">Sent</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Quote request <span className="text-orange-400">sent</span>
            </h1>
          </div>
        </div>
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
          <div className="rounded-2xl bg-white p-6 sm:p-8 text-center ring-1 ring-emerald-200">
            <CheckCircle className="mx-auto mb-3 size-14 text-emerald-600" aria-hidden="true" />
            <h2 className="text-xl font-bold text-gray-900">Thank you, {submittedName}</h2>
            <p className="mt-2 text-sm text-gray-600">
              We&apos;ve received your request and will get back to you at{' '}
              <strong className="text-emerald-700">{submittedEmail}</strong> within one business day.
            </p>
            <div className="mt-5 flex flex-col sm:flex-row justify-center gap-2">
              <a
                href={waLink(selectedService)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackWhatsAppClick('quote_success')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 hover:bg-green-500 px-5 py-2.5 text-sm font-semibold text-white"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> Chat on WhatsApp
              </a>
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 px-5 py-2.5 text-sm font-semibold text-gray-800"
                onClick={() => {
                  setIsSuccess(false);
                  setSelectedService('');
                }}
              >
                Submit another request
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Header band — matches Services */}
      <div className="bg-gradient-to-br from-[#06264d] via-[#0a3466] to-[#003d7a] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-9 grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <nav aria-label="Breadcrumb" className="mb-2 text-xs text-blue-100/80">
              <Link href="/" className="hover:text-white">Home</Link>
              <span className="mx-1.5">/</span>
              <span className="text-white">Get a Quote</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              {isOutOfStockRequest ? (
                <>Request this <span className="text-orange-400">item</span></>
              ) : isSourcingRequest ? (
                <>Help us source this <span className="text-orange-400">item</span></>
              ) : (
                <>Get a <span className="text-orange-400">quote</span></>
              )}
            </h1>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-blue-50/90">
              Free, no obligation. Tell us what you need — we&apos;ll scope it, price it, and get back to you within one
              business day.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <TrackedWhatsAppLink
                location="quote_hub_header"
                href={
                  selectedService
                    ? waLink(selectedService)
                    : `https://wa.me/${brand.whatsapp}?text=${encodeURIComponent("Hi BretuneTech! I'd like to get a quote.")}`
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 hover:bg-green-500 px-4 py-2.5 text-sm font-semibold"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </TrackedWhatsAppLink>
              <Link
                href="/services/book"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/40 hover:bg-white/10 px-4 py-2.5 text-sm font-semibold"
              >
                <CalendarDays className="w-4 h-4" /> Book a Visit
              </Link>
              <a
                href={`tel:${brand.phone.replace(/\s/g, '')}`}
                onClick={() => trackPhoneClick('quote_page')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/40 hover:bg-white/10 px-4 py-2.5 text-sm font-semibold"
              >
                <Phone className="w-4 h-4" /> {brand.phone}
              </a>
            </div>
          </div>
          <ul className="hidden sm:grid grid-cols-2 gap-2.5 text-sm">
            {[
              ['Written quote first', 'Approve the price before work'],
              ['Homes & businesses', 'Cape Town on-site, remote nationwide'],
              ['Same-day replies', 'Weekdays during business hours'],
              ['Your gear or ours', 'Supply, reuse or mix equipment'],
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
        <div className="grid gap-3 lg:grid-cols-5">
          <div className="lg:col-span-3 space-y-3">
            {isProductQuote && (
              <div className="rounded-2xl bg-white p-4 ring-1 ring-[#003d7a]/25 flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#003d7a] text-white">
                  <Package className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#003d7a]">
                    {isSourcingRequest
                      ? 'Item you are looking for'
                      : isOutOfStockRequest
                        ? 'Out-of-stock item'
                        : 'Product quote'}
                  </p>
                  <p className="text-sm font-bold text-gray-900">{productName}</p>
                  <p className="text-xs text-gray-500">
                    {productSku ? `SKU ${productSku} · ` : ''}Quantity {productQty}. Selecting a service below is
                    optional.
                  </p>
                </div>
              </div>
            )}

            {/* Step 1 */}
            <section className="rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-gray-200">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#003d7a] text-[11px] font-bold text-white">
                  1
                </span>
                Select a service
              </h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {serviceCatalog.map((svc) => {
                  const Icon = serviceIcons[svc.slug] ?? Wifi;
                  const active = selectedService === svc.slug;
                  return (
                    <button
                      key={svc.slug}
                      type="button"
                      onClick={() => {
                        setSelectedService(selectedService === svc.slug && isProductQuote ? '' : svc.slug);
                        setServiceError(false);
                      }}
                      className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-center text-xs font-semibold transition ${
                        active
                          ? 'border-[#003d7a] bg-sky-50 text-[#003d7a]'
                          : 'border-gray-200 text-gray-600 hover:border-[#003d7a]/30 hover:bg-sky-50/50'
                      }`}
                    >
                      <Icon className={`h-5 w-5 ${active ? 'text-[#003d7a]' : 'text-gray-400'}`} aria-hidden="true" />
                      {svc.name}
                    </button>
                  );
                })}
              </div>
              {serviceError && (
                <p className="mt-2 text-xs text-red-600">Please select the service you need.</p>
              )}
            </section>

            {/* Step 2 */}
            <section className="rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-gray-200">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#003d7a] text-[11px] font-bold text-white">
                  2
                </span>
                Your details
              </h2>
              <form onSubmit={onSubmit} className="space-y-3" noValidate>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="quote-name" className={labelCls}>Full name *</label>
                    <input
                      id="quote-name"
                      placeholder="Your full name"
                      className={inputCls}
                      {...register('name')}
                      aria-invalid={!!errors.name}
                      autoComplete="name"
                    />
                    {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="quote-company" className={labelCls}>
                      Company <span className="font-normal text-gray-400">(optional)</span>
                    </label>
                    <input
                      id="quote-company"
                      placeholder="Company name"
                      className={inputCls}
                      {...register('company')}
                      autoComplete="organization"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="quote-email" className={labelCls}>Email *</label>
                    <input
                      id="quote-email"
                      type="email"
                      placeholder="you@email.com"
                      className={inputCls}
                      {...register('email')}
                      aria-invalid={!!errors.email}
                      autoComplete="email"
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="quote-phone" className={labelCls}>Phone / WhatsApp</label>
                    <input
                      id="quote-phone"
                      type="tel"
                      placeholder="Your phone number"
                      className={inputCls}
                      {...register('phone')}
                      autoComplete="tel"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="quote-budget" className={labelCls}>Budget</label>
                    <select id="quote-budget" className={selectCls} {...register('budget')}>
                      <option value="">Select range (optional)</option>
                      {budgetOptions.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="quote-urgency" className={labelCls}>Timeline</label>
                    <select id="quote-urgency" className={selectCls} {...register('urgency')}>
                      <option value="">Select timeline (optional)</option>
                      {urgencyOptions.map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="quote-message" className={labelCls}>Requirements *</label>
                  <textarea
                    id="quote-message"
                    rows={5}
                    placeholder="Describe your requirements — site size, number of users, existing equipment, specific issues..."
                    className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#003d7a] focus:outline-none focus:ring-2 focus:ring-[#003d7a]/15"
                    {...register('message')}
                    aria-invalid={!!errors.message}
                  />
                  {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message.message}</p>}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-60 px-4 text-sm font-semibold text-white"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" /> Submit quote request
                    </>
                  )}
                </button>
              </form>
            </section>
          </div>

          {/* Sidebar */}
          <aside className="lg:col-span-2 space-y-3">
            <div className="rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-gray-200">
              <h3 className="text-sm font-bold text-gray-900 mb-1">Prefer to chat?</h3>
              <p className="text-xs text-gray-500 mb-3">
                Message us on WhatsApp and we&apos;ll respond as soon as we can.
              </p>
              <a
                href={
                  selectedService
                    ? waLink(selectedService)
                    : `https://wa.me/${brand.whatsapp}?text=${encodeURIComponent("Hi BretuneTech! I'd like to get a quote.")}`
                }
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackWhatsAppClick('quote_sidebar')}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 hover:bg-green-500 px-4 py-2.5 text-sm font-semibold text-white"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {selectedService
                  ? `WhatsApp — ${serviceCatalog.find((s) => s.slug === selectedService)?.name}`
                  : 'Chat on WhatsApp'}
              </a>
            </div>

            <div className="rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-gray-200">
              <h3 className="text-sm font-bold text-gray-900 mb-3">Quick WhatsApp enquiry</h3>
              <div className="space-y-1.5">
                {serviceCatalog.map((svc) => {
                  const Icon = serviceIcons[svc.slug] ?? Wifi;
                  return (
                    <a
                      key={svc.slug}
                      href={waLink(svc.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center gap-2.5 rounded-xl border border-gray-200 px-3 py-2.5 transition hover:border-emerald-300 hover:bg-emerald-50"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-emerald-600" aria-hidden="true" />
                      <span className="text-xs font-semibold text-gray-800 group-hover:text-emerald-800">{svc.name}</span>
                      <MessageCircle className="ml-auto h-3.5 w-3.5 shrink-0 text-gray-300 group-hover:text-emerald-500" aria-hidden="true" />
                    </a>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#06264d] to-[#003d7a] p-4 sm:p-5 text-white">
              <h3 className="text-sm font-bold mb-3">Why BretuneTech?</h3>
              <ul className="space-y-2.5 text-xs text-blue-100">
                {[
                  { icon: Shield, text: 'On-site work in Cape Town and the Western Cape' },
                  { icon: Zap, text: 'Remote support when the equipment is reachable' },
                  { icon: Phone, text: 'Phone and WhatsApp for enquiries' },
                  { icon: CheckCircle, text: 'Written quote before installation starts' },
                ].map((item) => (
                  <li key={item.text} className="flex items-start gap-2">
                    <item.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-400" aria-hidden="true" />
                    {item.text}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default function QuotePage() {
  return (
    <Suspense
      fallback={
        <div className="bg-gray-50 min-h-screen flex items-center justify-center text-sm text-gray-500">
          Loading quote form…
        </div>
      }
    >
      <QuotePageContent />
    </Suspense>
  );
}
