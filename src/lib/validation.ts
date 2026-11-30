import { z } from "zod";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isCollegeEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  return /^[^\s@]+@psgitech\.ac\.in$/.test(normalized);
}

export const credentialsSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
});

const productImageSchema = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    if (/^\/products\/[a-z0-9-]+\.svg$/.test(value)) return true;
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  }, "Enter an HTTP(S) image URL or a local product image path.");

export const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(1000),
  category: z.string().trim().min(2).max(80),
  price: z.number().finite().positive().max(100000),
  stock: z.number().int().min(0).max(100000),
  imageUrl: productImageSchema,
});

export const storeSettingsSchema = z.object({
  upiId: z
    .string()
    .trim()
    .min(3)
    .max(100)
    .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*@[A-Za-z0-9][A-Za-z0-9.-]*[A-Za-z0-9]$/),
});

export const cartItemsSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(100000),
      }),
    )
    .min(1)
    .max(100),
});

export const orderSchema = cartItemsSchema.extend({
  expectedTotalPaise: z.number().int().positive(),
});

export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}
