const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

export interface QuickLead {
  kind: 'stock-alert' | 'project';
  name?: string;
  email?: string;
  phone?: string;
  service?: string;
  budget?: string;
  urgency?: string;
  details?: Record<string, string>;
  product?: { name: string; slug: string; sku?: string };
  message?: string;
  /** Honeypot: leave empty. */
  website?: string;
}

/** Sends a quick lead (stock alert or project wizard) to the enquiries inbox. Throws with a readable message. */
export async function submitQuickLead(lead: QuickLead): Promise<void> {
  const res = await fetch(`${API_URL}/contact/lead`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lead),
  });
  if (res.ok) return;
  const data = await res.json().catch(() => ({}));
  if (res.status === 429) throw new Error('Too many requests. Please try again in a minute.');
  const fieldErrors = data?.errors && typeof data.errors === 'object' ? Object.values(data.errors).flat() : [];
  const fieldMsg = typeof fieldErrors[0] === 'string' ? fieldErrors[0] : undefined;
  throw new Error(fieldMsg || data?.error || data?.message || 'Could not send. Please try again or WhatsApp us.');
}

/** "082 123 4567" or "+27 82…" → true when it looks like a phone number. */
export function looksLikePhone(value: string): boolean {
  return value.replace(/\D/g, '').length >= 9 && !value.includes('@');
}
