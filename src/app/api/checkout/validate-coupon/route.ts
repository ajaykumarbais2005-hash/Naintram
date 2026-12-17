import { NextResponse } from "next/server";
import { couponValidationSchema, parseJsonBody } from "@/lib/api-validation";
import {
  parseCheckoutAddress,
  parseCheckoutItems,
  type CheckoutItem,
} from "@/lib/checkout";
import { calculateShipping, validateCoupon } from "@/lib/coupon";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";

function aggregateVariantQuantities(items: CheckoutItem[]): Map<string, number> {
  const quantities = new Map<string, number>();
  for (const item of items) {
    const variant = item.size_or_shade ?? "Standard";
    const key = `${item.product_id}:${variant}`;
    quantities.set(
      key,
      (quantities.get(key) ?? 0) + item.quantity
    );
  }
  return quantities;
}

export async function POST(request: Request) {
  const limit = rateLimit(request, "checkout-coupon", 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many coupon attempts." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  const parsed = await parseJsonBody(request, couponValidationSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const body = parsed.data;
  const items = parseCheckoutItems(body.items);
  const address = parseCheckoutAddress(body.address);
  const couponCode =
    typeof body.couponCode === "string" ? body.couponCode.trim() : "";
  if (!items || !address || !couponCode) {
    return NextResponse.json(
      { error: "Cart, address, and coupon code are required." },
      { status: 400 }
    );
  }
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      {
        error:
          "Coupons are unavailable in demo mode. Remove the coupon code to continue.",
      },
      { status: 503 }
    );
  }

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const productIds = [...new Set(items.map((item) => item.product_id))];
  const { data: products, error } = await supabase
    .from("products")
    .select("id,price,product_variants(*)")
    .in("id", productIds);

  if (error) {
    return NextResponse.json(
      { error: "Unable to verify the cart." },
      { status: 500 }
    );
  }

  const productMap = new Map(
    (products ?? []).map((product) => [product.id, product])
  );
  const quantities = aggregateVariantQuantities(items);
  let subtotal = 0;
  for (const [key, quantity] of quantities) {
    const [productId, variant] = key.split(":");
    const product = productMap.get(productId);
    const selectedVariant = product?.product_variants?.find(
      (candidate) => candidate.size_or_shade === variant
    );
    if (!product || !selectedVariant || quantity > Number(selectedVariant.stock)) {
      return NextResponse.json(
        { error: "One or more cart items are unavailable." },
        { status: 409 }
      );
    }
    subtotal += Number(product.price) * quantity;
  }

  const coupon = await validateCoupon(couponCode, subtotal);
  if (coupon.error) {
    return NextResponse.json({ error: coupon.error }, { status: 400 });
  }

  const shipping = calculateShipping(subtotal);
  const total = Math.round((subtotal - coupon.discount + shipping) * 100) / 100;
  return NextResponse.json({
    couponCode: coupon.code,
    discount: coupon.discount,
    shipping,
    subtotal,
    total,
  });
}
