import { NextResponse } from "next/server";
import { adminCouponSchema, parseJsonBody } from "@/lib/api-validation";
import { requireAdminApi } from "@/lib/supabase/admin-auth";

export async function POST(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const parsed = await parseJsonBody(request, adminCouponSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const coupon = parsed.data;

  const { data, error } = await guard.supabase
    .from("coupons")
    .insert(coupon)
    .select()
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ coupon: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const parsed = await parseJsonBody(request, adminCouponSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const coupon = parsed.data;
  const code = coupon.code;

  const { data, error } = await guard.supabase
    .from("coupons")
    .update({
      type: coupon.type,
      value: coupon.value,
      min_order: coupon.min_order,
      max_uses: coupon.max_uses,
      expires_at: coupon.expires_at,
      ...(coupon.active !== undefined ? { active: coupon.active } : {}),
    })
    .eq("code", code)
    .select()
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ coupon: data });
}
