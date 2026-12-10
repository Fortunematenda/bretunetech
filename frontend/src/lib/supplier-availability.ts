/**
 * Supplier availability codes from supplier price lists (e.g. Sensor):
 * A stock item, B limited, C low (confirm first), D order on request.
 * Products with a code show a label instead of a stock count.
 */
export type SupplierAvailability = 'A' | 'B' | 'C' | 'D';

export interface SupplierAvailabilityInfo {
  code: SupplierAvailability;
  /** Short label for product cards. */
  label: string;
  /** One line for the product page. */
  detail: string;
  /** Tailwind text colour for the label. */
  tone: string;
  /** Tailwind classes for the product-page note box. */
  box: string;
  /** Tailwind background for the status dot. */
  dot: string;
}

const INFO: Record<SupplierAvailability, Omit<SupplierAvailabilityInfo, 'code'>> = {
  A: {
    label: 'In stock',
    detail: 'In stock at our supplier. Ships in 2–5 work days.',
    tone: 'text-emerald-700',
    box: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
    dot: 'bg-emerald-500',
  },
  B: {
    label: 'Limited stock',
    detail: 'Limited stock at our supplier. Order soon, ships in 2–5 work days.',
    tone: 'text-amber-700',
    box: 'border-amber-200 bg-amber-50/70 text-amber-900',
    dot: 'bg-amber-500',
  },
  C: {
    label: 'Low stock',
    detail: 'Low stock at our supplier. We confirm availability before dispatch.',
    tone: 'text-orange-700',
    box: 'border-orange-200 bg-orange-50/70 text-orange-900',
    dot: 'bg-orange-500',
  },
  D: {
    label: 'Order on request',
    detail: 'Ordered in for you. Send a request and we will confirm price and lead time.',
    tone: 'text-[#003d7a]',
    box: 'border-sky-200 bg-sky-50/70 text-sky-900',
    dot: 'bg-sky-500',
  },
};

export function supplierAvailabilityOf(product: { supplierAvailability?: string | null } | null | undefined): SupplierAvailabilityInfo | null {
  const code = String(product?.supplierAvailability ?? '').trim().toUpperCase();
  if (code === 'A' || code === 'B' || code === 'C' || code === 'D') return { code, ...INFO[code] };
  return null;
}
