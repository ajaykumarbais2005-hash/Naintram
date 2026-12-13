import { createHmac, timingSafeEqual } from "node:crypto";

export interface CheckoutItem {
  product_id: string;
  quantity: number;
  size_or_shade: string | null;
}

export interface CheckoutAddress {
  fullName: string;
  phone: string;
  line: string;
  city: string;
  state: string;
  pin: string;
}

export interface CheckoutRequestRow {
  id: string;
  user_id: string;
  razorpay_order_id: string;
  items: CheckoutItem[];
  address: CheckoutAddress;
  coupon_code: string | null;
  discount: number;
  shipping: number;
  amount: number;
  created_at: string;
}

export function parseCheckoutItems(value: unknown): CheckoutItem[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 100) {
    return null;
  }

  const items: CheckoutItem[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") return null;
    const record = raw as Record<string, unknown>;
    const productId = record.product_id;
    const quantity = record.quantity;
    const variant = record.size_or_shade;

    if (
      typeof productId !== "string" ||
      productId.trim().length === 0 ||
      productId.trim().length > 80 ||
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 99 ||
      (variant !== null &&
        variant !== undefined &&
        (typeof variant !== "string" ||
          variant.trim().length === 0 ||
          variant.trim().length > 80))
    ) {
      return null;
    }

    items.push({
      product_id: productId.trim(),
      quantity,
      size_or_shade:
        typeof variant === "string" ? variant.trim() : null,
    });
  }

  return items;
}

export function parseCheckoutAddress(value: unknown): CheckoutAddress | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const fields = ["fullName", "phone", "line", "city", "state", "pin"] as const;
  const address: CheckoutAddress = {
    fullName: "",
    phone: "",
    line: "",
    city: "",
    state: "",
    pin: "",
  };

  for (const field of fields) {
    const raw = record[field];
    if (typeof raw !== "string" || raw.trim().length === 0) return null;
    const normalized = raw.trim();
    if (normalized.length > 160) return null;
    address[field] = normalized;
  }

  if (!/^\d{6}$/.test(address.pin)) return null;

  return address;
}

export function verifyRazorpaySignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(payload).digest();
  const received = Buffer.from(signature, "hex");
  return (
    expected.length === received.length &&
    timingSafeEqual(expected, received)
  );
}
