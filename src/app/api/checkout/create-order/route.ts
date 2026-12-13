import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { checkoutCreateSchema, parseJsonBody } from "@/lib/api-validation";
import { PRODUCTS } from "@/data/catalog";
import {
  parseCheckoutAddress,
  parseCheckoutItems,
  type CheckoutItem,
} from "@/lib/checkout";
import { calculateShipping, validateCoupon } from "@/lib/coupon";
import { checkPincodeServiceability } from "@/lib/serviceability";
import { getAuthenticatedProfile } from "@/lib/supabase/admin-auth";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";

interface RazorpayOrderResponse {
  id?: string;
  amount?: number;
  currency?: string;
  error?: { description?: string };
}

function aggregateQuantities(items: CheckoutItem[]): Map<string, number> {
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(
      item.product_id,
      (quantities.get(item.product_id) ?? 0) + item.quantity
    );
  }
  return quantities;
}

export async function POST(request: Request) {
  const limit = rateLimit(request, "checkout-create", 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many checkout attempts." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  const parsed = await parseJsonBody(request, checkoutCreateSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const body = parsed.data;
  const items = parseCheckoutItems(body.items);
  const address = parseCheckoutAddress(body.address);
  const couponCode =
    typeof body.couponCode === "string" ? body.couponCode.trim() : "";
  if (!items || !address) {
    return NextResponse.json(
      { error: "A valid cart and delivery address are required." },
      { status: 400 }
    );
  }

  if (isSupabaseServerConfigured()) {
    const serviceability = await checkPincodeServiceability(address.pin);
    if (!serviceability.serviceable) {
      return NextResponse.json(
        { error: serviceability.error ?? "PIN code is not serviceable." },
        { status: 409 }
      );
    }
  }

  if (!isSupabaseServerConfigured()) {
    const productMap = new Map(PRODUCTS.map((product) => [product.id, product]));
    const quantities = aggregateQuantities(items);
    let total = 0;

    for (const [productId, quantity] of quantities) {
      const product = productMap.get(productId);
      if (!product) {
        return NextResponse.json(
          { error: "One or more cart items no longer exist." },
          { status: 409 }
        );
      }
      if (quantity > product.stock) {
        return NextResponse.json(
          { error: "One or more cart items are out of stock." },
          { status: 409 }
        );
      }
      total += product.price * quantity;
    }

    const shipping = calculateShipping(total);
    const discount = 0;
    if (couponCode) {
      return NextResponse.json(
        { error: "Coupons require Supabase configuration." },
        { status: 503 }
      );
    }
    const finalTotal = Math.round((total - discount + shipping) * 100) / 100;
    const amount = Math.round(finalTotal * 100);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "The cart total is invalid." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      orderId: `demo_${randomUUID()}`,
      amount,
      currency: "INR",
      demo: true,
      discount,
      shipping,
      total: finalTotal,
      couponCode: null,
    });
  }

  const { supabase, user } = await getAuthenticatedProfile();
  if (!supabase || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const productIds = [...new Set(items.map((item) => item.product_id))];
  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, price, stock, sizes_or_shades")
    .in("id", productIds);

  if (productsError) {
    return NextResponse.json(
      { error: "Unable to verify the cart." },
      { status: 500 }
    );
  }

  const productMap = new Map(
    (products ?? []).map((product) => [product.id, product])
  );
  const quantities = aggregateQuantities(items);
  let total = 0;

  for (const item of items) {
    const product = productMap.get(item.product_id);
    if (!product) {
      return NextResponse.json(
        { error: "One or more cart items no longer exist." },
        { status: 409 }
      );
    }

    const options = Array.isArray(product.sizes_or_shades)
      ? product.sizes_or_shades
      : [];
    if (
      options.length > 0 &&
      (!item.size_or_shade || !options.includes(item.size_or_shade))
    ) {
      return NextResponse.json(
        { error: `A valid size or shade is required for ${product.id}.` },
        { status: 400 }
      );
    }

    const quantity = quantities.get(item.product_id) ?? 0;
    if (quantity > Number(product.stock)) {
      return NextResponse.json(
        { error: "One or more cart items are out of stock." },
        { status: 409 }
      );
    }
  }

  for (const [productId, quantity] of quantities) {
    const product = productMap.get(productId);
    if (!product) continue;
    total += Number(product.price) * quantity;
  }

  const couponValidation = await validateCoupon(couponCode, total);
  if (couponCode && couponValidation.error) {
    return NextResponse.json(
      { error: couponValidation.error },
      { status: 400 }
    );
  }

  const discount = couponValidation.discount;
  const shipping = calculateShipping(total);
  const finalTotal = Math.round((total - discount + shipping) * 100) / 100;
  const amount = Math.round(finalTotal * 100);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "The cart total is invalid." },
      { status: 400 }
    );
  }

  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return NextResponse.json(
      { error: "Razorpay is not configured." },
      { status: 503 }
    );
  }

  const receipt = `naintram-${randomUUID().slice(0, 24)}`;
  let razorpayResponse: Response;
  try {
    razorpayResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount,
        currency: "INR",
        receipt,
        notes: { user_id: user.id },
      }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to contact Razorpay." },
      { status: 502 }
    );
  }

  let razorpayOrder: RazorpayOrderResponse;
  try {
    razorpayOrder = (await razorpayResponse.json()) as RazorpayOrderResponse;
  } catch {
    return NextResponse.json(
      { error: "Razorpay returned an invalid response." },
      { status: 502 }
    );
  }

  if (!razorpayResponse.ok || !razorpayOrder.id) {
    return NextResponse.json(
      {
        error:
          razorpayOrder.error?.description ??
          "Unable to create the Razorpay order.",
      },
      { status: 502 }
    );
  }

  const { error: pendingError } = await supabase
    .from("checkout_requests")
    .insert({
      user_id: user.id,
      razorpay_order_id: razorpayOrder.id,
      items,
      address,
      coupon_code: couponValidation.code,
      discount,
      shipping,
      amount: finalTotal,
    });

  if (pendingError) {
    return NextResponse.json(
      { error: "Unable to save the checkout request." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    orderId: razorpayOrder.id,
    amount,
    currency: "INR",
    discount,
    shipping,
    total: finalTotal,
    couponCode: couponValidation.code,
  });
}
