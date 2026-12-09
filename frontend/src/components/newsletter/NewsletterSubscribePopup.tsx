'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Mail, X } from 'lucide-react';
import { newsletterPublicApi } from '@/lib/newsletter-api';
import { appToast } from '@/lib/toast';
import { Button } from '@/components/ui/button';

const STORAGE_DISMISS = 'bt_newsletter_popup_dismissed_until';
const STORAGE_DONE = 'bt_newsletter_subscribed';
const DISMISS_DAYS = 21;
const SHOW_DELAY_MS = 4500;

const CONSENT_SHORT =
  'I agree to receive marketing emails from BretuneTech. I can unsubscribe anytime.';

function shouldSkipPath(pathname: string | null): boolean {
  if (!pathname) return true;
  if (pathname.startsWith('/admin')) return true;
  if (pathname.startsWith('/newsletter/')) return true;
  if (pathname.startsWith('/checkout')) return true;
  if (pathname.startsWith('/account')) return true;
  if (pathname.startsWith('/cart')) return true;
  if (pathname.startsWith('/quote')) return true;
  // Product pages: don't cover the buy box / sticky Add to Cart bar.
  if (pathname.startsWith('/products/') && pathname.split('/').filter(Boolean).length >= 2 && pathname.split('/')[2] !== 'category') return true;
  return false;
}

export default function NewsletterSubscribePopup() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (shouldSkipPath(pathname)) {
      setVisible(false);
      return;
    }
    try {
      if (localStorage.getItem(STORAGE_DONE) === '1') return;
      const until = Number(localStorage.getItem(STORAGE_DISMISS) || '0');
      if (until && Date.now() < until) return;
    } catch {
      /* ignore */
    }

    const timer = window.setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  function dismiss() {
    setVisible(false);
    setExpanded(false);
    try {
      const until = Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000;
      localStorage.setItem(STORAGE_DISMISS, String(until));
    } catch {
      /* ignore */
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!consent) {
      appToast.error('Please tick the marketing consent box to subscribe.');
      return;
    }
    setLoading(true);
    try {
      const res = await newsletterPublicApi.subscribe({
        email,
        marketingConsent: true,
        source: 'website-popup',
      });
      appToast.success(
        res.requiresConfirmation
          ? 'Almost done — check your inbox to confirm (needed after a previous unsubscribe).'
          : 'You are on the BretuneTech newsletter list.',
      );
      try {
        localStorage.setItem(STORAGE_DONE, '1');
      } catch {
        /* ignore */
      }
      setVisible(false);
      setEmail('');
      setConsent(false);
    } catch (err: unknown) {
      appToast.error(err instanceof Error ? err.message : 'Could not subscribe');
    } finally {
      setLoading(false);
    }
  }

  if (!visible) return null;

  const isProductDetail =
    !!pathname &&
    pathname.startsWith('/products/') &&
    pathname.split('/').filter(Boolean).length >= 2;
  // Sit above MobileBottomNav on phones; flush lower when that nav is hidden (PDP / desktop).
  const bottomClass = isProductDetail
    ? 'bottom-4'
    : 'bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:bottom-5';

  return (
    <div className={`pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-3 md:justify-start md:px-4 ${bottomClass}`}>
      <div className="pointer-events-auto w-full max-w-md overflow-hidden rounded-xl border border-[#003d7a]/20 bg-white shadow-[0_8px_30px_rgba(0,45,100,0.18)] md:max-w-sm">
        <div className="flex items-start gap-3 bg-[#003d7a] px-3 py-2.5 text-white">
          <Mail className="mt-0.5 size-4 shrink-0 opacity-90" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-snug">Subscribe to BretuneTech newsletters</p>
            <p className="mt-0.5 text-[11px] leading-snug text-white/80">
              Product highlights, Wi-Fi tips and service updates. Unsubscribe anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="rounded p-1 text-white/80 transition hover:bg-white/10 hover:text-white"
            aria-label="Dismiss newsletter popup"
          >
            <X className="size-4" />
          </button>
        </div>

        {!expanded ? (
          <div className="flex items-center gap-2 px-3 py-2.5">
            <Button
              type="button"
              size="sm"
              className="flex-1 bg-[#003d7a] text-white hover:bg-[#002855]"
              onClick={() => setExpanded(true)}
            >
              Subscribe
            </Button>
            <button
              type="button"
              onClick={dismiss}
              className="shrink-0 px-2 text-xs text-gray-500 hover:text-gray-800"
            >
              Not now
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-2 px-3 py-3">
            <label className="sr-only" htmlFor="newsletter-popup-email">
              Email address
            </label>
            <input
              id="newsletter-popup-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.co.za"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-[#003d7a] focus:outline-none focus:ring-1 focus:ring-[#003d7a]"
            />
            <label className="flex gap-2 text-left text-[11px] leading-snug text-gray-600">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 size-3.5 shrink-0 rounded border-gray-300"
              />
              <span>{CONSENT_SHORT}</span>
            </label>
            <Button
              type="submit"
              disabled={loading}
              size="sm"
              className="w-full bg-[#003d7a] text-white hover:bg-[#002855]"
            >
              {loading ? 'Submitting…' : 'Subscribe'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
