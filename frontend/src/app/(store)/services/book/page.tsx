'use client';

import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Wifi, Cable, Camera, Router, Headset, Wrench, Radio, CheckCircle, ArrowLeft, Loader2, CalendarDays, MapPin, User, Mail, Phone, MessageCircle } from 'lucide-react';
import { brand, resolveServiceSlug, serviceCatalog } from '@/lib/brand';
import { TrackedPhoneLink, TrackedWhatsAppLink } from '@/components/analytics/TrackedLinks';
import { bookingsApi } from '@/lib/api';
import { trackGenerateLead } from '@/lib/analytics';

const SERVICE_TYPE_MAP: Record<string, string> = {
  'wifi-installations':      'WIFI_INSTALLATION',
  'network-installation':    'NETWORK_INSTALLATION',
  'fibre-installations':     'NETWORK_INSTALLATION',
  'cctv-setup':              'CCTV_SETUP',
  'mikrotik-configuration':  'MIKROTIK_CONFIGURATION',
  'remote-support':          'REMOTE_SUPPORT',
  'network-troubleshooting': 'NETWORK_TROUBLESHOOTING',
  'structured-cabling':      'STRUCTURED_CABLING',
  'point-to-point-wireless': 'POINT_TO_POINT_WIRELESS',
};

const SERVICE_ICONS: Record<string, any> = {
  'wifi-installations': Wifi,
  'network-installation': Cable,
  'cctv-setup': Camera,
  'mikrotik-configuration': Router,
  'remote-support': Headset,
  'network-troubleshooting': Wrench,
  'structured-cabling': Cable,
  'point-to-point-wireless': Radio,
};

const PROVINCES = ['Western Cape','Gauteng','KwaZulu-Natal','Eastern Cape','Free State','Limpopo','Mpumalanga','Northern Cape','North West'];

function Step({ n, icon: Icon, title }: { n: number; icon: typeof User; title: string }): React.ReactElement {
  return (
    <div className="flex items-center gap-2.5 mb-3">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#003d7a] text-[11px] font-bold text-white">{n}</span>
      <Icon className="h-4 w-4 text-[#003d7a]" aria-hidden="true" />
      <h2 className="text-sm font-bold text-gray-900">{title}</h2>
    </div>
  );
}

function BookForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const preselected = resolveServiceSlug(searchParams.get('service') || '');

  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    company: '',
    serviceType: preselected,
    address: '',
    city: '',
    province: '',
    postalCode: '',
    preferredDate: '',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [bookingRef, setBookingRef] = useState('');
  const [error, setError] = useState('');

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.serviceType) { setError('Please select a service.'); return; }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        serviceType: SERVICE_TYPE_MAP[form.serviceType] || form.serviceType,
        preferredDate: form.preferredDate ? new Date(form.preferredDate).toISOString() : undefined,
      };
      const result = await bookingsApi.create(payload);
      setBookingRef(result.bookingNumber || result.id);
      setSuccess(true);
      trackGenerateLead('service_booking');
    } catch (err: any) {
      setError(err.message || 'Failed to submit booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center px-4">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Booking Submitted!</h1>
        <p className="text-gray-500 mb-2">Your reference number is:</p>
        <p className="text-xl font-mono font-bold text-[#003d7a] mb-4">{bookingRef}</p>
        <p className="text-gray-500 text-sm mb-8">Our team will contact you within 1 business day to confirm your appointment.</p>
        <div className="flex gap-3 justify-center">
          <Link href="/services" className="px-5 py-2.5 border border-gray-300 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-50 transition-colors">
            Back to Services
          </Link>
          <Link href="/" className="px-5 py-2.5 bg-[#003d7a] text-white text-sm font-semibold rounded-lg hover:bg-blue-800 transition-colors">
            Go Home
          </Link>
        </div>
      </div>
    );
  }

  const inputCls =
    'w-full h-10 px-3 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#003d7a]/20 focus:border-[#003d7a]';
  const labelCls = 'block text-xs font-semibold text-gray-700 mb-1';
  const selectedService = serviceCatalog.find((svc) => svc.slug === form.serviceType);

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Header band */}
      <div className="bg-gradient-to-br from-[#06264d] via-[#0a3466] to-[#003d7a] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-7">
          <nav aria-label="Breadcrumb" className="mb-2 text-xs text-blue-100/80">
            <Link href="/" className="hover:text-white">Home</Link>
            <span className="mx-1.5">/</span>
            <Link href="/services" className="inline-flex items-center gap-1 hover:text-white">
              <ArrowLeft className="w-3 h-3" /> Services
            </Link>
            <span className="mx-1.5">/</span>
            <span className="text-white">Book</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Book a Service <span className="text-orange-400">Visit</span>
          </h1>
          <p className="mt-1 text-sm text-blue-50/90">
            Fill in your details and we&apos;ll confirm your appointment within 1 business day.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6 grid gap-5 lg:grid-cols-[1fr_320px] items-start">
        <form onSubmit={handleSubmit} className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-200 divide-y divide-gray-100">
          {/* 1. Service */}
          <section className="p-4 sm:p-5">
            <Step n={1} icon={Wrench} title="Choose a service" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label="Service required">
              {serviceCatalog.map((svc) => {
                const Icon = SERVICE_ICONS[svc.slug] ?? Wifi;
                const active = form.serviceType === svc.slug;
                return (
                  <button
                    key={svc.slug}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => set('serviceType', svc.slug)}
                    className={`relative flex flex-col items-start gap-1.5 rounded-xl border p-2.5 text-left text-xs font-semibold transition-all ${
                      active
                        ? 'border-[#003d7a] bg-[#003d7a] text-white shadow-sm'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-[#003d7a]/40 hover:bg-[#003d7a]/5'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-orange-300' : 'text-[#003d7a]'}`} />
                    <span className="leading-tight">{svc.name}</span>
                    {active && <CheckCircle className="absolute right-2 top-2 w-3.5 h-3.5 text-orange-300" />}
                  </button>
                );
              })}
            </div>
            {selectedService && (
              <p className="mt-2 text-xs text-gray-500 line-clamp-2">{selectedService.description}</p>
            )}
          </section>

          {/* 2. Contact */}
          <section className="p-4 sm:p-5">
            <Step n={2} icon={User} title="Your contact details" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="bk-name" className={labelCls}>Full name *</label>
                <input id="bk-name" required value={form.customerName} onChange={(e) => set('customerName', e.target.value)} placeholder="Your full name" className={inputCls} autoComplete="name" />
              </div>
              <div>
                <label htmlFor="bk-company" className={labelCls}>Company <span className="font-normal text-gray-400">(optional)</span></label>
                <input id="bk-company" value={form.company} onChange={(e) => set('company', e.target.value)} placeholder="Company name" className={inputCls} autoComplete="organization" />
              </div>
              <div>
                <label htmlFor="bk-email" className={labelCls}>Email *</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input id="bk-email" required type="email" value={form.customerEmail} onChange={(e) => set('customerEmail', e.target.value)} placeholder="you@email.com" className={`${inputCls} pl-9`} autoComplete="email" />
                </div>
              </div>
              <div>
                <label htmlFor="bk-phone" className={labelCls}>Phone *</label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input id="bk-phone" required type="tel" value={form.customerPhone} onChange={(e) => set('customerPhone', e.target.value)} placeholder="Your phone number" className={`${inputCls} pl-9`} autoComplete="tel" />
                </div>
              </div>
            </div>
          </section>

          {/* 3. Location */}
          <section className="p-4 sm:p-5">
            <Step n={3} icon={MapPin} title="Where is the work?" />
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              <div className="col-span-2 sm:col-span-6">
                <label htmlFor="bk-address" className={labelCls}>Street address *</label>
                <input id="bk-address" required value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="Street address" className={inputCls} autoComplete="street-address" />
              </div>
              <div className="col-span-2 sm:col-span-2">
                <label htmlFor="bk-city" className={labelCls}>City / suburb *</label>
                <input id="bk-city" required value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="Suburb or city" className={inputCls} autoComplete="address-level2" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bk-province" className={labelCls}>Province *</label>
                <select id="bk-province" required value={form.province} onChange={(e) => set('province', e.target.value)} className={inputCls}>
                  <option value="">Select...</option>
                  {PROVINCES.map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bk-postal" className={labelCls}>Postal code *</label>
                <input id="bk-postal" required value={form.postalCode} onChange={(e) => set('postalCode', e.target.value)} placeholder="Postal code" className={inputCls} autoComplete="postal-code" inputMode="numeric" />
              </div>
            </div>
          </section>

          {/* 4. Scheduling */}
          <section className="p-4 sm:p-5">
            <Step n={4} icon={CalendarDays} title="Date and notes" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="bk-date" className={labelCls}>Preferred date <span className="font-normal text-gray-400">(optional)</span></label>
                <input id="bk-date" type="date" value={form.preferredDate} onChange={(e) => set('preferredDate', e.target.value)}
                  min={new Date().toISOString().split('T')[0]} className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bk-notes" className={labelCls}>Notes <span className="font-normal text-gray-400">(optional)</span></label>
                <textarea id="bk-notes" rows={3} value={form.description} onChange={(e) => set('description', e.target.value)}
                  placeholder="Describe your setup, access notes or specific requirements..."
                  className={`${inputCls} h-auto py-2 resize-none`} />
              </div>
            </div>
          </section>

          <div className="p-4 sm:p-5 bg-gray-50/60 rounded-b-2xl">
            {error && <p className="mb-3 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">{error}</p>}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <button type="submit" disabled={submitting}
                className="inline-flex items-center justify-center gap-2 h-11 px-6 bg-orange-500 hover:bg-orange-400 text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-50 sm:min-w-[200px]">
                {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</> : <><CalendarDays className="w-4 h-4" /> Book Service</>}
              </button>
              <p className="text-xs text-gray-500">No payment needed now. We confirm the visit and quote before any work starts.</p>
            </div>
          </div>
        </form>

        {/* Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-gradient-to-br from-[#06264d] to-[#003d7a] p-5 text-white">
            <h2 className="text-sm font-bold mb-3">What happens next</h2>
            <ol className="space-y-3 text-sm">
              {[
                ['We call you', 'Within 1 business day to confirm the details.'],
                ['Site visit or photos', 'We check the property and what is needed.'],
                ['Written quote', 'You approve the price before work starts.'],
              ].map(([title, text], i) => (
                <li key={title} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-500 text-[11px] font-bold">{i + 1}</span>
                  <span>
                    <span className="block font-semibold">{title}</span>
                    <span className="block text-xs text-blue-100/80">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
            <h2 className="text-sm font-bold text-gray-900 mb-1">Prefer to talk?</h2>
            <p className="text-xs text-gray-500 mb-3">Message or call us and we&apos;ll book it for you.</p>
            <div className="grid gap-2">
              <TrackedWhatsAppLink
                location="service_book_sidebar"
                href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent('Hi BretuneTech! I would like to book a service visit.')}`}
                className="inline-flex items-center justify-center gap-2 h-10 rounded-xl bg-green-600 hover:bg-green-500 text-white text-sm font-semibold"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp us
              </TrackedWhatsAppLink>
              <TrackedPhoneLink
                location="service_book_sidebar"
                href={`tel:${brand.phone.replace(/\s/g, '')}`}
                className="inline-flex items-center justify-center gap-2 h-10 rounded-xl border border-gray-300 hover:border-[#003d7a] text-gray-800 text-sm font-semibold"
              >
                <Phone className="w-4 h-4" /> {brand.phone}
              </TrackedPhoneLink>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 ring-1 ring-gray-200 text-xs text-gray-600">
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 shrink-0 text-[#003d7a]" />
              <span>
                On-site work across Cape Town, mainly the Southern Peninsula and Southern Suburbs.{' '}
                <Link href="/services/areas/cape-town" className="font-semibold text-[#003d7a] hover:underline">Coverage details</Link>
              </span>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function BookServicePage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-gray-400">Loading...</div>}>
      <BookForm />
    </Suspense>
  );
}
