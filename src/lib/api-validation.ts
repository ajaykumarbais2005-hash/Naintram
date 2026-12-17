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
  payment_method: z.enum(["online", "cod"]).default("online"),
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
  variants: z.array(
    z.object({
      size_or_shade: z.string().trim().min(1).max(80),
      stock: z.number().int().min(0).max(1000000),
      sku: z.string().trim().min(1).max(80).optional(),
    })
  ).min(1).max(100),
  image_url: z.string().url().nullable().optional(),
});

export const adminProductUpdateSchema = adminProductCreateSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export const adminOrderStatusSchema = z.object({
  status: z.enum(["Placed", "Packed", "Shipped", "Delivered"]),
  courier_name: z.string().trim().min(1).max(80).optional(),
  tracking_url: z.string().url().max(2048).optional(),
  payment_status: z.enum(["paid"]).optional(),
});

export const savedAddressSchema = z.object({
  label: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(160),
  phone: z.string().trim().min(1).max(160),
  line1: z.string().trim().min(1).max(160),
  city: z.string().trim().min(1).max(160),
  state: z.string().trim().min(1).max(160),
  pincode: z.string().regex(/^[0-9]{6}$/),
  is_default: z.boolean().optional(),
});

export const savedAddressUpdateSchema = savedAddressSchema.partial().refine(
  (value) => Object.keys(value).length > 0
);

export const adminVariantStockSchema = z.object({
  size_or_shade: z.string().trim().min(1).max(80),
  stock: z.number().int().min(0).max(1000000),
});

export const trackOrderSchema = z.object({
  order_id: uuidSchema,
  phone: z.string().trim().min(1).max(160),
});

export const returnRequestSchema = z.object({
  order_id: uuidSchema,
  order_item_id: uuidSchema,
  type: z.enum(["return", "exchange"]),
  reason: z.string().trim().min(3).max(1000).transform(sanitizeUserText),
  unopened: z.boolean(),
});

export const returnStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "received", "refunded"]),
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
