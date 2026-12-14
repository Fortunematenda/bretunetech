'use client';

import { useEffect, useState } from 'react';
import { BellRing, Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { looksLikePhone, submitQuickLead } from '@/lib/leads';
import { trackGenerateLead } from '@/lib/analytics';

const STORAGE_KEY = 'bt-stock-alerts';

function savedAlerts(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

interface StockAlertBoxProps {
  product: { name: string; slug: string; sku?: string | null };
  /** Shorter copy for "order on request" items. */
  onRequest?: boolean;
  className?: string;
}

/** "Tell me when it's available": one field (WhatsApp number or email), sent to the enquiries inbox. */
export default function StockAlertBox({ product, onRequest, className }: StockAlertBoxProps) {
  const [contact, setContact] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    if (savedAlerts().includes(product.slug)) setState('done');
  }, [product.slug]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = contact.trim();
    const isPhone = looksLikePhone(value);
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    if (!isPhone && !isEmail) {
      setError('Enter a WhatsApp number or an email address.');
      return;
    }
    setError('');
    setState('sending');
    try {
      await submitQuickLead({
        kind: 'stock-alert',
        phone: isPhone ? value : undefined,
        email: isEmail ? value : undefined,
        product: { name: product.name, slug: product.slug, sku: product.sku || undefined },
        website: honeypot,
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...savedAlerts(), product.slug].slice(-50)));
      trackGenerateLead('stock_alert');
      setState('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send. Please try again.');
      setState('idle');
    }
  };

  if (state === 'done') {
    return (
      <div className={cn('flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5', className)}>
        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
        <p className="text-sm text-emerald-900">
          <span className="font-semibold">You&apos;re on the list.</span> We&apos;ll let you know as soon as it&apos;s
          available, with the price and lead time.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={cn('rounded-xl border border-slate-200 bg-slate-50 p-3.5', className)} noValidate>
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <BellRing className="h-4 w-4 text-[#003d7a]" aria-hidden="true" />
        {onRequest ? 'Get the lead time on WhatsApp' : 'Tell me when it’s available'}
      </p>
      <p className="mt-0.5 text-xs text-slate-500">No account needed. We only contact you about this item.</p>
      <div className="mt-2.5 flex gap-2">
        <label htmlFor={`stock-alert-${product.slug}`} className="sr-only">WhatsApp number or email</label>
        <input
          id={`stock-alert-${product.slug}`}
          type="text"
          inputMode="email"
          autoComplete="tel"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="WhatsApp number or email"
          className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder-slate-400 focus:border-[#003d7a] focus:outline-none"
        />
        {/* Honeypot: hidden from people, bots fill it */}
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="hidden"
          name="website"
        />
        <button
          type="submit"
          disabled={state === 'sending'}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[#003d7a] px-4 text-sm font-semibold text-white hover:bg-[#002a55] disabled:opacity-60"
        >
          {state === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          Notify me
        </button>
      </div>
      {error ? <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p> : null}
    </form>
  );
}
