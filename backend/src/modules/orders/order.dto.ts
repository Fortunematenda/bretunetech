import { z } from 'zod';

export const createOrderSchema = z.object({
  addressId: z.string().uuid().optional(),
  paymentMethod: z.enum(['EFT', 'PAYFAST', 'OZOW', 'WHATSAPP']).default('EFT'),
  notes: z.string().max(1000).optional(),
  idempotencyKey: z.string().uuid().optional(), // Prevent duplicate orders
});

// Guest checkout: no account needed. A lightweight (unverified, passwordless) customer
// record is created behind the scenes so orders, invoices and admin views keep working.
export const guestOrderSchema = z.object({
  email: z.string().email('Invalid email address').max(255).trim().toLowerCase(),
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  phone: z.string().trim().max(30).optional(),
  items: z
    .array(
      z
        .object({
          productId: z.string().min(1).optional(),
          bundleId: z.string().min(1).optional(),
          quantity: z.number().int().positive().max(999),
          warehouseLocation: z.enum(['CPT', 'JHB', 'DBN']).optional(),
        })
        .refine((i) => i.productId || i.bundleId, { message: 'Either productId or bundleId must be provided' })
    )
    .min(1, 'Cart is empty')
    .max(100),
  address: z.object({
    street: z.string().min(1).max(200).trim(),
    suburb: z.string().max(100).trim().optional(),
    city: z.string().min(1).max(100).trim(),
    province: z.string().min(1).max(100).trim(),
    postalCode: z.string().min(1).max(10).trim(),
    formattedAddress: z.string().max(500).optional(),
    placeId: z.string().max(200).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    addressVerified: z.boolean().default(false),
  }),
  paymentMethod: z.enum(['EFT', 'PAYFAST', 'OZOW', 'WHATSAPP']).default('EFT'),
  notes: z.string().max(1000).optional(),
  idempotencyKey: z.string().uuid().optional(),
  acceptedTerms: z.literal(true, { message: 'Please accept the terms to place your order' }),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED']),
});

export const listOrdersQuerySchema = z.object({
  status: z.enum(['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED']).optional(),
  page: z.string().regex(/^\d+$/).default('1'),
  limit: z.string().regex(/^\d+$/).default('20'),
});

export type CreateOrderDto = z.infer<typeof createOrderSchema>;
export type GuestOrderDto = z.infer<typeof guestOrderSchema>;
export type UpdateOrderStatusDto = z.infer<typeof updateOrderStatusSchema>;
export type ListOrdersQueryDto = z.infer<typeof listOrdersQuerySchema>;
