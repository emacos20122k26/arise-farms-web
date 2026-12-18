import { z } from 'zod';

const emailSchema = z.string().trim().email().max(254).transform((value) => value.toLowerCase());

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  phone: z.string().trim().max(40).optional().default(''),
  subject: z.string().trim().min(2).max(160),
  message: z.string().trim().min(10).max(5000),
});

export const newsletterSchema = z.object({
  email: emailSchema,
});

export const productQuerySchema = z.object({
  category: z.string().trim().max(100).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(['name', 'price-asc', 'price-desc', 'newest']).default('name'),
});

export const productCreateSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(5000).default(''),
  price: z.string().regex(/^\d+(?:\.\d{1,7})?$/),
  currency: z.literal('PI').default('PI'),
  unit: z.string().trim().min(1).max(40),
  stock: z.number().int().min(0).max(1000000),
  isActive: z.boolean().default(true),
  features: z.array(z.string().trim().min(1).max(120)).max(20).default([]),
  categoryId: z.string().min(1),
  images: z.array(z.object({
    url: z.string().url().max(2048),
    altText: z.string().trim().max(200).optional(),
  })).max(10).default([]),
});

export const productUpdateSchema = productCreateSchema.partial();

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  password: z.string().min(12).max(128),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const piAuthenticationSchema = z.object({
  accessToken: z.string().trim().min(1).max(4096),
});

export const orderCreateSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  customerEmail: emailSchema,
  customerPhone: z.string().trim().min(5).max(40),
  deliveryAddress: z.string().trim().min(5).max(500),
  deliveryInstructions: z.string().trim().max(1000).optional(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().min(1).max(1000),
  })).min(1).max(50),
});

export const piInitializeSchema = z.object({
  orderReference: z.string().min(1).max(100),
  accessToken: z.string().min(1).max(4096),
});

export const orderStatusSchema = z.object({
  status: z.enum(['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'PAYMENT_FAILED']),
});
