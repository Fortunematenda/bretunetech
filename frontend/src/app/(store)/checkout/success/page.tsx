'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ShieldCheck, AlertCircle, MessageCircle } from 'lucide-react';
import { brand } from '@/lib/brand';
import NetworkMotionPath from '@/components/sections/NetworkMotionPath';

/** Where PayFast sends the customer back after paying (or cancelling). */
function CheckoutResult() {
  const params = useSearchParams();
  const orderNumber = (params.get('order') || '').slice(0, 40);
  const cancelled = params.get('cancelled') === '1';
  const waText = encodeURIComponent(
    `Hi BretuneTech, I need help paying for order ${orderNumber || '(number unknown)'}.`,
  );

  return (
    <div className="relative max-w-2xl mx-auto px-4 py-16 text-center overflow-hidden">
      {!cancelled && <NetworkMotionPath variant="success" className="opacity-70" />}
      <div className="relative z-[2]">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 ${
            cancelled ? 'bg-amber-100' : 'bg-green-100'
          }`}
        >
          {cancelled ? (
            <AlertCircle className="w-8 h-8 text-amber-600" />
          ) : (
            <ShieldCheck className="w-8 h-8 text-green-600" />
          )}
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-3">
          {cancelled ? 'Payment cancelled' : 'Thank you for your order!'}
        </h1>
        {orderNumber && (
          <p className="text-gray-500 mb-2">
            Order Number:{' '}
            <span className="text-[#003d7a] font-mono font-bold">{orderNumber}</span>
          </p>
        )}
        <p className="text-gray-500 mb-8">
          {cancelled
            ? 'Your order is saved but not paid yet. Message us and we will help you complete payment.'
            : 'Your payment is being confirmed. You will receive an email as soon as it clears.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {cancelled && (
            <a
              href={`https://wa.me/${brand.whatsapp}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-xl transition-colors"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp us
            </a>
          )}
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-6 py-3 border border-gray-300 hover:bg-gray-100 text-gray-700 font-medium rounded-xl transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-gray-400">Loading…</div>}>
      <CheckoutResult />
    </Suspense>
  );
}
