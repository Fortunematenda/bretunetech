'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { newsletterPublicApi } from '@/lib/newsletter-api';

function UnsubscribeInner() {
  const params = useSearchParams();
  const id = params.get('id');
  const token = params.get('token');
  const isTest = params.get('test') === '1';
  const hasLink = Boolean(id && token);

  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isTest) {
      setError(
        'This test was sent to an address that is not on the subscriber list, so there is nothing to remove.',
      );
      return;
    }
    if (!hasLink) {
      setError(
        'This unsubscribe link is incomplete. Open Unsubscribe from the latest BretuneTech email — the link includes a secure token.',
      );
    }
  }, [hasLink, isTest]);

  async function unsub() {
    if (!hasLink || !id || !token) return;
    setBusy(true);
    setError('');
    try {
      const res = await newsletterPublicApi.unsubscribe({ subscriberId: id, token });
      if (!res.ok) throw new Error('Request failed');
      setDone(true);
    } catch {
      setError('Could not process unsubscribe. Contact support@bretunetech.com.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-16 text-center">
      <h1 className="mb-4 text-2xl font-bold text-[#003d7a]">Unsubscribe</h1>
      {done ? (
        <p className="text-gray-600">You have been removed from BretuneTech marketing emails.</p>
      ) : (
        <>
          <p className="mb-6 text-gray-600">
            One click removes you from future marketing messages (POPIA direct marketing).
          </p>
          {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
          {hasLink ? (
            <button
              type="button"
              onClick={unsub}
              disabled={busy}
              className="rounded-lg bg-[#003d7a] px-6 py-3 text-white hover:bg-[#002952] disabled:opacity-60"
            >
              {busy ? 'Removing…' : 'Unsubscribe'}
            </button>
          ) : (
            <p className="text-sm text-gray-500">
              Need help? Email{' '}
              <a className="text-[#003d7a] underline" href="mailto:support@bretunetech.com">
                support@bretunetech.com
              </a>
            </p>
          )}
        </>
      )}
      <p className="mt-8 text-sm">
        <Link href="/">Home</Link> · <Link href="/products">Shop</Link>
      </p>
    </main>
  );
}

export default function UnsubscribePage() {
  return (
    <Suspense fallback={<main className="p-16 text-center">Loading…</main>}>
      <UnsubscribeInner />
    </Suspense>
  );
}
