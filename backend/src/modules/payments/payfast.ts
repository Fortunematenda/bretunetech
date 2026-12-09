/**
 * PayFast (https://payfast.io) redirect checkout + ITN (Instant Transaction Notification).
 *
 * Switched OFF until PAYFAST_ENABLED="true" and the merchant credentials are set in backend/.env.
 * Use PAYFAST_SANDBOX="true" with sandbox credentials to test end-to-end first.
 */
import crypto from 'crypto';
import { logger } from '../../lib/logger';

const log = logger.child('PayFast');

// Order PayFast documents for the payment form; the signature must follow it.
const PROCESS_FIELD_ORDER = [
  'merchant_id', 'merchant_key', 'return_url', 'cancel_url', 'notify_url',
  'name_first', 'name_last', 'email_address', 'cell_number',
  'm_payment_id', 'amount', 'item_name', 'item_description',
  'custom_int1', 'custom_int2', 'custom_int3', 'custom_int4', 'custom_int5',
  'custom_str1', 'custom_str2', 'custom_str3', 'custom_str4', 'custom_str5',
  'email_confirmation', 'confirmation_address', 'payment_method',
];

export const payfastConfig = () => ({
  enabled: process.env.PAYFAST_ENABLED === 'true',
  merchantId: (process.env.PAYFAST_MERCHANT_ID || '').trim(),
  merchantKey: (process.env.PAYFAST_MERCHANT_KEY || '').trim(),
  passphrase: (process.env.PAYFAST_PASSPHRASE || '').trim(),
  sandbox: process.env.PAYFAST_SANDBOX === 'true',
  frontendUrl: (process.env.FRONTEND_URL || 'https://bretunetech.com').replace(/\/$/, ''),
  notifyUrl:
    process.env.PAYFAST_NOTIFY_URL || 'https://api.bretunetech.com/api/payments/payfast/notify',
});

export function isPayFastEnabled() {
  const c = payfastConfig();
  return c.enabled && !!c.merchantId && !!c.merchantKey;
}

const host = () => (payfastConfig().sandbox ? 'sandbox.payfast.co.za' : 'www.payfast.co.za');

/** PHP-style urlencode (what PayFast signs with): uppercase hex, spaces as "+". */
export function pfEncode(value: string) {
  return encodeURIComponent(value.trim())
    .replace(/[!'()*~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())
    .replace(/%20/g, '+');
}

function md5(s: string) {
  return crypto.createHash('md5').update(s).digest('hex');
}

function paramString(pairs: [string, string][]) {
  return pairs.map(([k, v]) => `${k}=${pfEncode(v)}`).join('&');
}

function withPassphrase(s: string) {
  const { passphrase } = payfastConfig();
  return passphrase ? `${s}&passphrase=${pfEncode(passphrase)}` : s;
}

export interface PayFastCheckout {
  action: string;
  fields: Record<string, string>;
}

/** Build the signed form the browser POSTs to PayFast. */
export function buildPayFastCheckout(order: {
  id: string;
  orderNumber: string;
  totalPrice: number;
  customer: { firstName?: string | null; lastName?: string | null; email: string };
}): PayFastCheckout {
  const c = payfastConfig();
  const values: Record<string, string> = {
    merchant_id: c.merchantId,
    merchant_key: c.merchantKey,
    return_url: `${c.frontendUrl}/checkout/success?order=${encodeURIComponent(order.orderNumber)}`,
    cancel_url: `${c.frontendUrl}/checkout/success?order=${encodeURIComponent(order.orderNumber)}&cancelled=1`,
    notify_url: c.notifyUrl,
    name_first: (order.customer.firstName || '').slice(0, 100),
    name_last: (order.customer.lastName || '').slice(0, 100),
    email_address: order.customer.email.slice(0, 100),
    m_payment_id: order.id,
    amount: order.totalPrice.toFixed(2),
    item_name: `BretuneTech order ${order.orderNumber}`.slice(0, 100),
  };
  const pairs = PROCESS_FIELD_ORDER.filter((k) => values[k] !== undefined && values[k].trim() !== '').map(
    (k) => [k, values[k].trim()] as [string, string],
  );
  const signature = md5(withPassphrase(paramString(pairs)));
  return {
    action: `https://${host()}/eng/process`,
    fields: { ...Object.fromEntries(pairs), signature },
  };
}

/**
 * Validate an ITN: signature, then confirm with PayFast's own server, then the amount.
 * Returns the parsed result only when every check passes.
 */
export async function validatePayFastItn(
  body: Record<string, unknown>,
  expectedAmount: (orderId: string) => Promise<number | null>,
): Promise<{ ok: true; orderId: string; status: string; pfPaymentId: string } | { ok: false; reason: string }> {
  const pairs: [string, string][] = [];
  for (const [k, v] of Object.entries(body)) {
    if (k === 'signature') break; // PayFast signs every field before "signature", in received order
    pairs.push([k, v == null ? '' : String(v)]);
  }
  const base = paramString(pairs);
  const expectedSig = md5(withPassphrase(base));
  if (typeof body.signature !== 'string' || body.signature !== expectedSig) {
    return { ok: false, reason: 'signature mismatch' };
  }

  // Server-to-server confirmation that PayFast really sent this notification.
  try {
    const res = await fetch(`https://${host()}/eng/query/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: base,
      signal: AbortSignal.timeout(10000),
    });
    const text = (await res.text()).trim();
    if (text !== 'VALID') return { ok: false, reason: `server validation returned ${text.slice(0, 40)}` };
  } catch (err: any) {
    return { ok: false, reason: `server validation failed: ${err?.message}` };
  }

  const orderId = String(body.m_payment_id || '');
  const amount = await expectedAmount(orderId);
  if (amount == null) return { ok: false, reason: 'order not found' };
  if (Math.abs(amount - Number(body.amount_gross)) > 0.01) {
    return { ok: false, reason: `amount mismatch (expected ${amount}, got ${body.amount_gross})` };
  }

  log.info('ITN validated', { orderId, status: body.payment_status });
  return {
    ok: true,
    orderId,
    status: String(body.payment_status || ''),
    pfPaymentId: String(body.pf_payment_id || ''),
  };
}
