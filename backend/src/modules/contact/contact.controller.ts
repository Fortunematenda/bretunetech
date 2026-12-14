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
        html: `
          <h2>${esc(subject)}</h2>
          <p><strong>${esc(name)}</strong><br>${esc(contactLine)}</p>
          ${waDigits.length >= 9 ? `<p><a href="https://wa.me/${waDigits}" style="background:#25D366;color:#fff;padding:8px 14px;border-radius:6px;text-decoration:none;font-weight:bold">Reply on WhatsApp</a></p>` : ''}
          <p style="white-space:pre-wrap;background:#f5f5f5;padding:15px;border-radius:5px;max-width:600px">${esc(message)}</p>
        `,
      });
    } catch (emailError: any) {
      log.error('Failed to send quick lead email:', { error: emailError.message });
    }

    res.status(200).json({ success: true });
  })
);

export default router;
