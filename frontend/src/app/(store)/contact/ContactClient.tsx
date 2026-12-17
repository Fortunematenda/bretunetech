'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Mail,
  Phone,
  Clock3,
  Send,
  CheckCircle,
  Loader2,
  MessageCircle,
  Globe,
  Building2,
  ArrowRight,
} from 'lucide-react';
import { brand } from '@/lib/brand';
import { COMPANY } from '@/lib/company';
import { LinkedinIcon, FacebookIcon } from '@/components/ui/SocialIcons';
import { trackGenerateLead, trackPhoneClick, trackWhatsAppClick } from '@/lib/analytics';
import { useForm, zodResolver, z } from '@/lib/form';
import { appToast } from '@/lib/toast';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name'),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().optional(),
  company: z.string().trim().optional(),
  message: z.string().trim().min(10, 'Please provide a bit more detail (10+ characters)'),
});

type ContactFormValues = z.infer<typeof contactSchema>;

const inputCls =
  'h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#003d7a] focus:outline-none focus:ring-2 focus:ring-[#003d7a]/15';
const labelCls = 'mb-1.5 block text-xs font-semibold text-gray-700';

export default function ContactClient() {
  const [isSuccess, setIsSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      company: '',
      message: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const res = await fetch(`${API_URL}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || 'Failed to submit enquiry');
      }

      setIsSuccess(true);
      trackGenerateLead('contact');
      reset();
      appToast.success('Enquiry submitted successfully');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      appToast.error(message);
    }
  });

  return (
    <>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5 mb-8">
        {/* Contact info */}
        <aside className="lg:col-span-2 rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-gray-200">
          <h3 className="text-sm font-bold text-gray-900 mb-3">Contact information</h3>
          <ul className="space-y-3 text-sm text-gray-600">
            <li className="flex items-start gap-2.5">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#003d7a]" aria-hidden="true" />
              <span>{COMPANY.legalName}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#003d7a]" aria-hidden="true" />
              <a href={COMPANY.website} className="hover:text-[#003d7a] font-medium" target="_blank" rel="noopener noreferrer">
                {COMPANY.website.replace(/^https?:\/\//, '')}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#003d7a]" aria-hidden="true" />
              <a href={`mailto:${COMPANY.email}`} className="hover:text-[#003d7a] font-medium">
                {COMPANY.email}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#003d7a]" aria-hidden="true" />
              <a
                href={`tel:${brand.phone.replace(/\s/g, '')}`}
                onClick={() => trackPhoneClick('contact_page')}
                className="hover:text-[#003d7a] font-medium"
              >
                {brand.phone}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-[#003d7a]" aria-hidden="true" />
              <span>Mon – Fri, 08:00 – 17:30</span>
            </li>
          </ul>

          <a
            href={`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent('Hi BretuneTech, I have a question.')}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackWhatsAppClick('contact_page')}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 hover:bg-green-500 px-4 py-2.5 text-sm font-semibold text-white"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" /> Chat on WhatsApp
          </a>

          <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
            <Link href="/services" className="flex items-center gap-1 text-xs font-semibold text-[#003d7a] hover:underline">
              View services <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link href="/services/book" className="flex items-center gap-1 text-xs font-semibold text-[#003d7a] hover:underline">
              Book a site visit <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>

        {/* Form / success */}
        {isSuccess ? (
          <div className="lg:col-span-3 rounded-2xl bg-white p-6 sm:p-8 ring-1 ring-emerald-200 text-center flex flex-col items-center justify-center">
            <CheckCircle className="mb-3 size-14 text-emerald-600" aria-hidden="true" />
            <h3 className="text-xl font-bold text-gray-900">Enquiry submitted</h3>
            <p className="mt-2 max-w-md text-sm text-gray-600">
              Thank you. Our team will review your request and get back to you shortly at{' '}
              <strong className="text-emerald-700">{brand.email}</strong>.
            </p>
            <button
              type="button"
              onClick={() => setIsSuccess(false)}
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#003d7a] hover:bg-[#0055a4] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Send another enquiry
            </button>
          </div>
        ) : (
          <div className="lg:col-span-3 rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-gray-200">
            <h3 className="text-sm font-bold text-gray-900 mb-3">Request a callback</h3>
            <form onSubmit={onSubmit} className="space-y-3" noValidate>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className={labelCls}>Full name *</label>
                  <input
                    id="name"
                    placeholder="Your full name"
                    className={inputCls}
                    {...register('name')}
                    aria-invalid={!!errors.name}
                    autoComplete="name"
                  />
                  {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
                </div>
                <div>
                  <label htmlFor="company" className={labelCls}>Company <span className="font-normal text-gray-400">(optional)</span></label>
                  <input
                    id="company"
                    placeholder="Company name"
                    className={inputCls}
                    {...register('company')}
                    autoComplete="organization"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className={labelCls}>Email *</label>
                <input
                  id="email"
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
                <label htmlFor="phone" className={labelCls}>Phone <span className="font-normal text-gray-400">(optional)</span></label>
                <input
                  id="phone"
                  type="tel"
                  placeholder="Your phone number"
                  className={inputCls}
                  {...register('phone')}
                  autoComplete="tel"
                />
              </div>

              <div>
                <label htmlFor="message" className={labelCls}>Message *</label>
                <textarea
                  id="message"
                  rows={5}
                  placeholder="Tell us about your network requirements, site location and timeline..."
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
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Submit enquiry
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Social — compact, same card language */}
      <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">Follow BretuneTech</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2">
        <a
          href="https://www.linkedin.com/company/bretunetech"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-gray-200 transition hover:ring-[#003d7a]/40 hover:shadow-md"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0A66C2] text-white">
            <LinkedinIcon className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-bold text-gray-900">LinkedIn</span>
            <span className="block text-xs text-gray-500 mt-0.5">Industry updates and company news</span>
            <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#003d7a]">
              Follow us <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </span>
        </a>
        <a
          href="https://www.facebook.com/bretunetech"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-gray-200 transition hover:ring-[#003d7a]/40 hover:shadow-md"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1877F2] text-white">
            <FacebookIcon className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-bold text-gray-900">Facebook</span>
            <span className="block text-xs text-gray-500 mt-0.5">Product launches and promotions</span>
            <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#003d7a]">
              Follow us <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </span>
        </a>
      </div>
    </>
  );
}
