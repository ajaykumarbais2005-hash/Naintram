import { z } from "zod";

export const emptySchema = z.object({});
export const uuidSchema = z.string().uuid();

export const checkoutCreateSchema = z.object({
  items: z.array(
    z.object({
      product_id: z.string().trim().min(1).max(80),
      quantity: z.number().int().min(1).max(99),
      size_or_shade: z.string().trim().min(1).max(80).nullable().optional(),
    })
  ).min(1).max(100),
  address: z.object({
    fullName: z.string().trim().min(1).max(160),
    phone: z.string().trim().min(1).max(160),
    line: z.string().trim().min(1).max(160),
    city: z.string().trim().min(1).max(160),
    state: z.string().trim().min(1).max(160),
    pin: z.string().regex(/^[0-9]{6}$/),
  }),
  couponCode: z.string().trim().max(40).nullable().optional(),
});

export const checkoutVerifySchema = z.object({
  razorpay_order_id: z.string().trim().min(1).max(80),
  razorpay_payment_id: z.string().trim().min(1).max(80),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i),
});

export const couponValidationSchema = checkoutCreateSchema.pick({
  items: true,
  address: true,
}).extend({
  couponCode: z.string().trim().min(1).max(40),
});

export const pincodeSchema = z.object({
  pincode: z.string().regex(/^[0-9]{6}$/),
});

export const wishlistPostSchema = z.object({
  product_ids: z.array(uuidSchema).min(1).max(100),
});

export const reviewSchema = z.object({
  product_id: uuidSchema,
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).transform(sanitizeUserText),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100).transform(sanitizeUserText),
  email: z.string().trim().email().max(254),
  message: z.string().trim().min(10).max(2000).transform(sanitizeUserText),
  website: z.string().max(200).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(6).max(128),
});

export const adminSettingsSchema = z.object({
  low_stock_threshold: z.number().int().min(0).max(100000),
});

export const adminCouponSchema = z.object({
  code: z.string().trim().min(1).max(40).transform((value) => value.toUpperCase()),
  type: z.enum(["percent", "flat"]),
  value: z.number().finite().min(0).max(100000),
  min_order: z.number().finite().min(0).max(1000000),
  max_uses: z.number().int().min(1).max(1000000),
  expires_at: z.string().datetime({ offset: true }).nullable().optional(),
  active: z.boolean().optional(),
}).refine(
  (coupon) => coupon.type !== "percent" || coupon.value <= 100,
  { message: "Percent coupon value cannot exceed 100", path: ["value"] }
);

export const adminProductCreateSchema = z.object({
  name: z.string().trim().min(1).max(160),
  category: z.enum(["clothing", "cosmetics"]),
  description: z.string().trim().max(4000),
  price: z.number().finite().min(0).max(1000000),
  stock: z.number().int().min(0).max(1000000),
  sizes_or_shades: z.array(z.string().trim().min(1).max(80)).max(100),
  image_url: z.string().url().nullable().optional(),
});

export const adminProductUpdateSchema = adminProductCreateSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export const adminOrderStatusSchema = z.object({
  status: z.enum(["Placed", "Packed", "Shipped", "Delivered"]),
  courier_name: z.string().trim().min(1).max(80).optional(),
  tracking_url: z.string().url().max(2048).optional(),
});

export const searchSchema = z.object({
  q: z.string().trim().min(1).max(80),
});

export const recentSchema = z.object({
  ids: z.string().transform((value) =>
    value.split(",").map((id) => id.trim()).filter(Boolean).slice(0, 8)
  ).refine((ids) => ids.every((id) => uuidSchema.safeParse(id).success)),
});

export const exportSchema = z.object({
  type: z.enum(["orders", "customers", "inventory"]),
});

export const wishlistDeleteSchema = z.object({
  product_id: uuidSchema,
});

export const uploadSchema = z.object({
  file: z.instanceof(File),
});

export function sanitizeUserText(value: string): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>
): Promise<{ data: T } | { error: string }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { error: "Invalid JSON payload." };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid request data." };
  }
  return { data: parsed.data };
}

export function parseSearchParams<T>(
  request: Request,
  schema: z.ZodType<T>
): { data: T } | { error: string } {
  const parsed = schema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams)
  );
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid query data." };
  }
  return { data: parsed.data };
}

export function parseParams<T>(
  params: Record<string, string>,
  schema: z.ZodType<T>
): { data: T } | { error: string } {
  const parsed = schema.safeParse(params);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid route data." };
  }
  return { data: parsed.data };
}

export function parseFormData<T>(
  formData: FormData,
  schema: z.ZodType<T>
): { data: T } | { error: string } {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid form data." };
  }
  return { data: parsed.data };
}
