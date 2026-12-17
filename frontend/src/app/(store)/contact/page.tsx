import Link from 'next/link';
import { CalendarDays, CheckCircle2, FileText, Mail, MessageCircle, Phone } from 'lucide-react';
import { brand } from '@/lib/brand';
import { TrackedWhatsAppLink } from '@/components/analytics/TrackedLinks';
import ContactClient from './ContactClient';

export default function ContactPage() {
  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Header band — matches Services */}
      <div className="bg-gradient-to-br from-[#06264d] via-[#0a3466] to-[#003d7a] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-9 grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <nav aria-label="Breadcrumb" className="mb-2 text-xs text-blue-100/80">
              <Link href="/" className="hover:text-white">Home</Link>
              <span className="mx-1.5">/</span>
              <span className="text-white">Contact Us</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              Let&apos;s plan your <span className="text-orange-400">network upgrade</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-blue-50/90">
              Tell us about your site, goals and timeline. Our team will come back with a scoped recommendation and
              quote. BretuneTech serves Cape Town and businesses across South Africa.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <a
                href={`tel:${brand.phone.replace(/\s/g, '')}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 px-4 py-2.5 text-sm font-semibold"
              >
                <Phone className="w-4 h-4" /> {brand.phone}
              </a>
              <TrackedWhatsAppLink
                location="contact_hub_header"
                href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent('Hi BretuneTech, I have a question.')}`}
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
              <Link
                href="/quote"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/40 hover:bg-white/10 px-4 py-2.5 text-sm font-semibold"
              >
                <FileText className="w-4 h-4" /> Request a Quote
              </Link>
            </div>
          </div>
          <ul className="hidden sm:grid grid-cols-2 gap-2.5 text-sm">
            {[
              ['Same-day replies', 'Weekdays during business hours'],
              ['Written quotes', 'Scope and price before work starts'],
              ['Cape Town on-site', 'Remote support nationwide'],
              ['Sales & support', brand.email],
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
        <div className="flex items-end justify-between gap-3 mb-3">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 flex items-center gap-2">
            <Mail className="w-5 h-5 text-[#003d7a]" /> Send an enquiry
          </h2>
        </div>
        <ContactClient />
      </div>
    </div>
  );
}
