import "server-only";

import { createServiceClient } from "@/lib/supabase/service";

export interface CouponValidation {
  code: string | null;
  discount: number;
  error?: string;
}

export function calculateShipping(subtotal: number): number {
  return subtotal >= 999 ? 0 : 79;
}

export async function validateCoupon(
  code: string,
  subtotal: number
): Promise<CouponValidation> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return { code: null, discount: 0 };
  }

  try {
    const supabase = createServiceClient();
    const { data: coupon, error } = await supabase
      .from("coupons")
      .select("code,type,value,min_order,max_uses,used_count,expires_at,active")
      .eq("code", normalized)
      .maybeSingle();

    if (error || !coupon) {
      return { code: null, discount: 0, error: "Coupon is invalid." };
    }

    if (
      !coupon.active ||
      (coupon.expires_at && new Date(coupon.expires_at).getTime() <= Date.now()) ||
      Number(coupon.used_count) >= Number(coupon.max_uses)
    ) {
      return {
        code: null,
        discount: 0,
        error: "Coupon is expired or no longer available.",
      };
    }

    if (subtotal < Number(coupon.min_order)) {
      return {
        code: null,
        discount: 0,
        error: `Minimum order for this coupon is ₹${Number(coupon.min_order).toFixed(0)}.`,
      };
    }

    const discount =
      coupon.type === "percent"
        ? Math.min(subtotal, subtotal * (Number(coupon.value) / 100))
        : Math.min(subtotal, Number(coupon.value));

    return {
      code: normalized,
      discount: Math.round(discount * 100) / 100,
    };
  } catch (error) {
    return {
      code: null,
      discount: 0,
      error: error instanceof Error ? error.message : "Unable to validate coupon.",
    };
  }
}
