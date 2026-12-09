'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ShoppingCart, Truck, X } from 'lucide-react';
import { useCartStore } from '@/store/cart-store';
import { publicApi } from '@/lib/api';
import { formatPrice } from '@/lib/utils';

const AUTO_CLOSE_MS = 7000;
const MOBILE_QUERY = '(max-width: 767px)';

function subscribeMobile(cb: () => void) {
  const mq = window.matchMedia(MOBILE_QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

/**
 * Slides in after "Add to Cart": right-side panel on desktop, bottom sheet on mobile
 * (drag down to dismiss). Shows the item, cart total and how far to free delivery.
 */
export default function MiniCart() {
  const pathname = usePathname();
  const open = useCartStore((s) => s.miniCartOpen);
  const lastAdded = useCartStore((s) => s.lastAdded);
  const close = useCartStore((s) => s.closeMiniCart);
  const subtotal = useCartStore((s) => s.total());
  const count = useCartStore((s) => s.itemCount());
  const reduceMotion = useReducedMotion();
  const [freeOver, setFreeOver] = useState<number | null>(null);
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false,
  );

  useEffect(() => {
    publicApi
      .getShippingSettings()
      .then((s) => setFreeOver(s?.enableFreeShipping ? s.freeShippingThreshold : null))
      .catch(() => setFreeOver(null));
  }, []);

  // Close when navigating and after a few seconds of no interaction.
  useEffect(() => {
    close();
  }, [pathname, close]);
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(close, AUTO_CLOSE_MS);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, lastAdded?.at, close]);

  const remaining = freeOver != null ? Math.max(0, freeOver - subtotal) : null;
  const progress = freeOver ? Math.min(100, (subtotal / freeOver) * 100) : 0;

  const panel = isMobile
    ? { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' } }
    : { initial: { x: '110%' }, animate: { x: 0 }, exit: { x: '110%' } };

  return (
    <AnimatePresence>
      {open && lastAdded && (
        <>
          <motion.div
            key="mini-cart-backdrop"
            className="fixed inset-0 z-[1300] bg-black/25 md:bg-transparent"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />
          <motion.aside
            key="mini-cart"
            role="dialog"
            aria-label="Added to cart"
            {...panel}
            transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
            drag={isMobile ? 'y' : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 80 || info.velocity.y > 500) close();
            }}
            className="fixed z-[1310] bg-white shadow-2xl inset-x-0 bottom-0 rounded-t-2xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:inset-x-auto md:bottom-auto md:right-4 md:top-24 md:w-[360px] md:rounded-2xl md:border md:border-slate-200"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 md:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                <motion.span
                  initial={reduceMotion ? false : { scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 18, delay: 0.1 }}
                  className="grid size-6 place-items-center rounded-full bg-emerald-600 text-white"
                >
                  <Check className="size-4" aria-hidden="true" />
                </motion.span>
                Added to cart
              </p>
              <button type="button" onClick={close} aria-label="Close" className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-white">
                {lastAdded.image ? (
                  <Image src={lastAdded.image} alt="" fill sizes="64px" className="object-contain p-1" />
                ) : (
                  <ShoppingCart className="m-auto mt-4 size-6 text-slate-300" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-semibold text-slate-900">{lastAdded.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Qty {lastAdded.quantity} · {formatPrice(lastAdded.price * lastAdded.quantity)}
                </p>
              </div>
            </div>

            {remaining != null && (
              <div className="mt-4 rounded-xl bg-slate-50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <Truck className="size-4 text-[#003d7a]" aria-hidden="true" />
                  {remaining > 0 ? (
                    <>You&apos;re <strong>{formatPrice(remaining)}</strong> away from free delivery</>
                  ) : (
                    <strong className="text-emerald-700">You qualify for free delivery 🎉</strong>
                  )}
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                  <motion.div
                    className="h-full rounded-full bg-emerald-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: reduceMotion ? 0 : 0.6, ease: 'easeOut' }}
                  />
                </div>
              </div>
            )}

            <p className="mt-3 flex justify-between text-sm">
              <span className="text-slate-500">Cart ({count} {count === 1 ? 'item' : 'items'})</span>
              <span className="font-bold text-slate-900">{formatPrice(subtotal)}</span>
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/cart" onClick={close} className="flex min-h-11 items-center justify-center rounded-xl border border-[#003d7a] text-sm font-semibold text-[#003d7a] hover:bg-blue-50">
                View cart
              </Link>
              <Link href="/checkout" onClick={close} className="flex min-h-11 items-center justify-center rounded-xl bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700">
                Checkout
              </Link>
            </div>
            <button type="button" onClick={close} className="mt-2 w-full py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800">
              Continue shopping
            </button>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
