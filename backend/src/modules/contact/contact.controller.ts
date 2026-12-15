import { Router, Request, Response } from 'express';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../middleware/error-handler';
import { z } from 'zod';
import { logger } from '../../lib/logger';
import prisma from '../../lib/prisma';
import { mailer as transporter } from '../../lib/mailer';
import { strictLimiter } from '../../middleware/rate-limit';

const log = logger.child('ContactController');

const contactSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Valid email is required'),
  phone: z.string().max(20).optional(),
  company: z.string().max(100).optional(),
  message: z.string().min(10, 'Message must be at least 10 characters').max(5000),
  service: z.string().optional(),
  budget: z.string().optional(),
  urgency: z.string().optional(),
});

const router = Router();

// POST /api/contact - Submit contact form
router.post(
  '/',
  validate(contactSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { name, email, phone, company, message, service, budget, urgency } = req.body;

    // Log the inquiry
    log.info('Contact form submitted', { name, email, phone, company, service, budget, urgency });

    // Save to database
    try {
      await prisma.enquiry.create({
        data: { name, email, phone, company, service, budget, urgency, message },
      });
      log.info('Enquiry saved to database', { name, email });
    } catch (dbError: any) {
      log.error('Failed to save enquiry to database:', { error: dbError.message });
    }

    // Send email to sales@bretunetech.com
    try {
      const subject = service ? `Quote Request — ${service} from ${name}` : `New Enquiry from ${name}`;
      const emailBody = `
${service ? 'Quote Request' : 'New Enquiry'} from Bretunetech Website

Name: ${name}
Email: ${email}
Phone: ${phone || 'Not provided'}
Company: ${company || 'Not provided'}${service ? `
Service: ${service}` : ''}${budget ? `
Budget: ${budget}` : ''}${urgency ? `
Timeline: ${urgency}` : ''}

Message:
${message}

---
Sent from: ${req.headers.origin || 'Bretunetech Website'}
IP: ${req.ip}
      `.trim();

      await transporter.sendMail({
        from: `"Bretunetech Website" <${process.env.SMTP_USER || 'noreply@bretunetech.com'}>`,
        to: 'sales@bretunetech.com',
        replyTo: email,
        subject,
        text: emailBody,
        html: `
          <h2>${service ? '🔧 Quote Request' : '📩 New Enquiry'} from Bretunetech Website</h2>
          <table style="border-collapse: collapse; width: 100%; max-width: 600px;">
            <tr><td style="padding: 8px; border: 1px solid #ddd; background:#f9f9f9;"><strong>Name:</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${name}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd; background:#f9f9f9;"><strong>Email:</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${email}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd; background:#f9f9f9;"><strong>Phone:</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${phone || 'Not provided'}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #ddd; background:#f9f9f9;"><strong>Company:</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${company || 'Not provided'}</td></tr>
            ${service ? `<tr><td style="padding: 8px; border: 1px solid #ddd; background:#f9f9f9;"><strong>Service:</strong></td><td style="padding: 8px; border: 1px solid #ddd; color:#003d7a; font-weight:bold;">${service}</td></tr>` : ''}
            ${budget ? `<tr><td style="padding: 8px; border: 1px solid #ddd; background:#f9f9f9;"><strong>Budget:</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${budget}</td></tr>` : ''}
            ${urgency ? `<tr><td style="padding: 8px; border: 1px solid #ddd; background:#f9f9f9;"><strong>Timeline:</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${urgency}</td></tr>` : ''}
          </table>
          <h3>Message:</h3>
          <p style="white-space: pre-wrap; background: #f5f5f5; padding: 15px; border-radius: 5px; max-width:600px;">${message.replace(/\n/g, '<br>')}</p>
        `,
      });

      log.info('Email sent successfully to sales@bretunetech.com');
    } catch (emailError: any) {
      log.error('Failed to send email:', { error: emailError.message });
      // Don't fail the request if email fails - still show success to user
    }

    res.status(200).json({
      success: true,
      message: 'Thank you for your enquiry. We will get back to you shortly.',
    });
  })
);

// ─── Quick leads (stock alerts, project price wizard) ─────────────────────────
// Lighter than the full contact form: a WhatsApp number OR an email is enough.

const leadSchema = z
  .object({
    kind: z.enum(['stock-alert', 'project']),
    name: z.string().trim().max(100).optional(),
    email: z.string().trim().email('Enter a valid email').max(200).optional().or(z.literal('')),
    phone: z.string().trim().max(30).optional().or(z.literal('')),
    service: z.string().trim().max(120).optional(),
    budget: z.string().trim().max(100).optional(),
    urgency: z.string().trim().max(100).optional(),
    details: z.record(z.string(), z.string().max(300)).optional(),
    product: z
      .object({
        name: z.string().max(300),
        slug: z.string().max(200),
        sku: z.string().max(100).optional(),
      })
      .optional(),
    message: z.string().trim().max(2000).optional(),
    website: z.string().max(200).optional(), // honeypot: real people never fill this
  })
  .refine((v) => (v.phone && v.phone.replace(/\D/g, '').length >= 9) || !!v.email, {
    message: 'Add a WhatsApp number or an email so we can reach you',
    path: ['phone'],
  });

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

function detailRowsHtml(details: Record<string, string> | undefined): string {
  const entries = Object.entries(details || {}).filter(([, v]) => !!v?.trim());
  if (!entries.length) return '';
  return entries
    .map(
      ([k, v], i) => `
      <tr>
        <td style="padding:12px 16px;border-bottom:1px solid #e8eef5;background:${i % 2 ? '#f8fafc' : '#ffffff'};width:34%;font-size:13px;color:#64748b;font-weight:600;vertical-align:top;">${esc(k)}</td>
        <td style="padding:12px 16px;border-bottom:1px solid #e8eef5;background:${i % 2 ? '#f8fafc' : '#ffffff'};font-size:14px;color:#0f172a;font-weight:600;">${esc(v)}</td>
      </tr>`,
    )
    .join('');
}

function buildLeadEmailHtml(opts: {
  isStock: boolean;
  subject: string;
  name: string;
  phone?: string;
  email?: string;
  service: string;
  urgency?: string;
  budget?: string;
  details?: Record<string, string>;
  product?: { name: string; slug: string; sku?: string };
  message?: string;
  site: string;
  waDigits: string;
}): string {
  const badgeBg = opts.isStock ? '#b45309' : '#003d7a';
  const badgeLabel = opts.isStock ? 'Stock alert' : 'Project quote';
  const area = opts.details?.Area?.trim();
  const subtitle = opts.isStock
    ? 'Someone wants to be notified when this item is back in stock.'
    : area
      ? `${esc(opts.service)} · ${esc(area)}`
      : esc(opts.service);

  const productBlock =
    opts.product
      ? `
      <tr>
        <td style="padding:0 28px 20px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #dbe4f0;border-radius:10px;overflow:hidden;">
            <tr><td style="padding:10px 14px;background:#003d7a;color:#fff;font-size:12px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;">Product</td></tr>
            <tr><td style="padding:14px;background:#fff;">
              <div style="font-size:15px;font-weight:700;color:#0f172a;margin:0 0 6px;">${esc(opts.product.name)}</div>
              ${opts.product.sku ? `<div style="font-size:12px;color:#64748b;margin:0 0 10px;">SKU ${esc(opts.product.sku)}</div>` : ''}
              <a href="${esc(opts.site)}/products/${esc(opts.product.slug)}" style="display:inline-block;font-size:13px;font-weight:700;color:#003d7a;text-decoration:none;">View product →</a>
            </td></tr>
          </table>
        </td>
      </tr>`
      : '';

  const detailsHtml = detailRowsHtml(opts.details);
  const detailBlock = detailsHtml
    ? `
      <tr>
        <td style="padding:0 28px 8px;">
          <div style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#64748b;margin:0 0 8px;">Project details</div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #dbe4f0;border-radius:10px;overflow:hidden;">
            ${detailsHtml}
          </table>
        </td>
      </tr>`
    : '';

  const metaRows = [
    opts.urgency ? ['Timeline', opts.urgency] : null,
    opts.budget ? ['Budget', opts.budget] : null,
  ].filter(Boolean) as [string, string][];

  const metaBlock =
    metaRows.length && !opts.details?.Timeline && !opts.details?.Budget
      ? `
      <tr>
        <td style="padding:0 28px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #dbe4f0;border-radius:10px;overflow:hidden;">
            ${metaRows
              .map(
                ([k, v], i) => `
              <tr>
                <td style="padding:12px 16px;border-bottom:1px solid #e8eef5;background:${i % 2 ? '#f8fafc' : '#ffffff'};width:34%;font-size:13px;color:#64748b;font-weight:600;">${esc(k)}</td>
                <td style="padding:12px 16px;border-bottom:1px solid #e8eef5;background:${i % 2 ? '#f8fafc' : '#ffffff'};font-size:14px;color:#0f172a;font-weight:600;">${esc(v)}</td>
              </tr>`,
              )
              .join('')}
          </table>
        </td>
      </tr>`
      : '';

  const noteBlock = opts.message
    ? `
      <tr>
        <td style="padding:8px 28px 20px;">
          <div style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#64748b;margin:0 0 8px;">Notes</div>
          <div style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:14px;line-height:1.5;color:#334155;white-space:pre-wrap;">${esc(opts.message)}</div>
        </td>
      </tr>`
    : '';

  const waButton =
    opts.waDigits.length >= 9
      ? `<a href="https://wa.me/${opts.waDigits}" style="display:inline-block;background:#25D366;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">Reply on WhatsApp</a>`
      : '';

  const mailButton = opts.email
    ? `<a href="mailto:${esc(opts.email)}" style="display:inline-block;background:#003d7a;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;${waButton ? 'margin-left:8px;' : ''}">Reply by email</a>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#eef2f7;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f7;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #d7e0ec;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
        <tr>
          <td style="background:linear-gradient(135deg,#003d7a 0%,#0055a4 100%);padding:22px 28px;">
            <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:rgba(255,255,255,0.75);font-weight:700;margin:0 0 8px;">BretuneTech · Website lead</div>
            <div style="display:inline-block;background:${badgeBg};color:#fff;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;padding:4px 10px;border-radius:999px;margin:0 0 12px;border:1px solid rgba(255,255,255,0.25);">${badgeLabel}</div>
            <h1 style="margin:0;font-size:22px;line-height:1.3;color:#ffffff;font-weight:700;">${esc(opts.subject.replace(/^Project lead:\s*/i, '').replace(/^Stock alert lead:\s*/i, ''))}</h1>
            <p style="margin:8px 0 0;font-size:14px;color:rgba(255,255,255,0.85);">${subtitle}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 28px 8px;">
            <div style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#64748b;margin:0 0 10px;">Customer</div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #dbe4f0;border-radius:10px;overflow:hidden;">
              <tr>
                <td style="padding:14px 16px;background:#f8fafc;">
                  <div style="font-size:17px;font-weight:700;color:#0f172a;margin:0 0 6px;">${esc(opts.name)}</div>
                  ${opts.phone ? `<div style="font-size:14px;color:#334155;margin:0 0 4px;">📱 <a href="tel:${esc(opts.phone)}" style="color:#003d7a;text-decoration:none;font-weight:600;">${esc(opts.phone)}</a></div>` : ''}
                  ${opts.email ? `<div style="font-size:14px;color:#334155;">✉️ <a href="mailto:${esc(opts.email)}" style="color:#003d7a;text-decoration:none;font-weight:600;">${esc(opts.email)}</a></div>` : ''}
                </td>
              </tr>
            </table>
          </td>
        </tr>
        ${waButton || mailButton ? `
        <tr>
          <td style="padding:16px 28px 20px;">
            ${waButton}${mailButton}
          </td>
        </tr>` : ''}
        ${productBlock}
        ${detailBlock}
        ${metaBlock}
        ${noteBlock}
        <tr>
          <td style="padding:18px 28px 24px;border-top:1px solid #e8eef5;">
            <p style="margin:0;font-size:12px;line-height:1.5;color:#94a3b8;">
              Sent from the BretuneTech website project wizard.<br>
              Reply to this email to contact the customer directly${opts.email ? '' : ' (no reply-to email was provided)'}.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// POST /api/contact/lead
router.post(
  '/lead',
  strictLimiter,
  validate(leadSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof leadSchema>;
    if (body.website) {
      res.status(200).json({ success: true }); // bot: pretend it worked
      return;
    }

    const site = (process.env.FRONTEND_URL || 'https://bretunetech.com').replace(/\/$/, '');
    const isStock = body.kind === 'stock-alert';
    const service = isStock ? 'Stock alert' : body.service || 'Project quote';
    const lines: string[] = [];
    if (body.product) {
      lines.push(`${isStock ? 'Wants to be told when available' : 'Product'}: ${body.product.name}${body.product.sku ? ` (SKU ${body.product.sku})` : ''}`);
      lines.push(`Link: ${site}/products/${body.product.slug}`);
    }
    for (const [k, v] of Object.entries(body.details || {})) if (v) lines.push(`${k}: ${v}`);
    if (body.message) lines.push('', body.message);
    const message = lines.join('\n') || service;
    const name = body.name || (isStock ? 'Stock alert request' : 'Website lead');
    const contactLine = [body.phone && `WhatsApp/phone: ${body.phone}`, body.email && `Email: ${body.email}`].filter(Boolean).join(' · ');

    log.info('Quick lead submitted', { kind: body.kind, service });

    try {
      await prisma.enquiry.create({
        data: {
          name,
          email: body.email || '',
          phone: body.phone || null,
          service,
          budget: body.budget || null,
          urgency: body.urgency || null,
          message,
        },
      });
    } catch (dbError: any) {
      log.error('Failed to save quick lead:', { error: dbError.message });
    }

    try {
      const waDigits = (body.phone || '').replace(/\D/g, '').replace(/^0/, '27');
      const subject = isStock
        ? `Stock alert lead: ${body.product?.name?.slice(0, 80) || 'product'}`
        : `Project lead: ${service}${body.details?.Area ? ` in ${body.details.Area}` : ''}`;
      await transporter.sendMail({
        from: `"Bretunetech Website" <${process.env.SMTP_USER || 'noreply@bretunetech.com'}>`,
        to: 'sales@bretunetech.com',
        ...(body.email ? { replyTo: body.email } : {}),
        subject,
        text: `${subject}\n\nName: ${name}\n${contactLine}\n\n${message}`,
        html: buildLeadEmailHtml({
          isStock,
          subject,
          name,
          phone: body.phone || undefined,
          email: body.email || undefined,
          service,
          urgency: body.urgency || undefined,
          budget: body.budget || undefined,
          details: body.details,
          product: body.product,
          message: body.message,
          site,
          waDigits,
        }),
      });
    } catch (emailError: any) {
      log.error('Failed to send quick lead email:', { error: emailError.message });
    }

    res.status(200).json({ success: true });
  })
);

export default router;
