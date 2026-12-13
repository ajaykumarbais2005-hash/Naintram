import { NextResponse } from "next/server";
import { checkoutVerifySchema, parseJsonBody } from "@/lib/api-validation";
import {
  verifyRazorpaySignature,
  type CheckoutRequestRow,
} from "@/lib/checkout";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { getAuthenticatedProfile } from "@/lib/supabase/admin-auth";
import { createServiceClient } from "@/lib/supabase/service";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limit = rateLimit(request, "checkout-verify", 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  const { supabase, user } = await getAuthenticatedProfile();
  if (!supabase || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = await parseJsonBody(request, checkoutVerifySchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const body = parsed.data;

  const razorpayOrderId =
    typeof body.razorpay_order_id === "string"
      ? body.razorpay_order_id.trim()
      : "";
  const razorpayPaymentId =
    typeof body.razorpay_payment_id === "string"
      ? body.razorpay_payment_id.trim()
      : "";
  const razorpaySignature =
    typeof body.razorpay_signature === "string"
      ? body.razorpay_signature.trim()
      : "";

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return NextResponse.json(
      { error: "Missing payment verification fields." },
      { status: 400 }
    );
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return NextResponse.json(
      { error: "Razorpay is not configured." },
      { status: 503 }
    );
  }

  const validSignature = verifyRazorpaySignature(
    `${razorpayOrderId}|${razorpayPaymentId}`,
    razorpaySignature,
    keySecret
  );
  if (!validSignature) {
    return NextResponse.json(
      { error: "Payment signature verification failed." },
      { status: 400 }
    );
  }

  const { data: checkoutRequest, error: checkoutError } = await supabase
    .from("checkout_requests")
    .select("*")
    .eq("razorpay_order_id", razorpayOrderId)
    .eq("user_id", user.id)
    .maybeSingle<CheckoutRequestRow>();

  if (checkoutError) {
    return NextResponse.json(
      { error: "Unable to load the checkout request." },
      { status: 500 }
    );
  }

  if (!checkoutRequest) {
    return NextResponse.json(
      { error: "Checkout request not found." },
      { status: 404 }
    );
  }

  const serviceSupabase = createServiceClient();
  const { data: orderId, error: rpcError } = await serviceSupabase.rpc(
    "create_paid_order",
    {
      p_user_id: user.id,
      p_razorpay_order_id: razorpayOrderId,
      p_razorpay_payment_id: razorpayPaymentId,
      p_address: checkoutRequest.address,
      p_items: checkoutRequest.items,
      p_coupon_code: checkoutRequest.coupon_code,
      p_expected_amount: checkoutRequest.amount,
    }
  );

  if (rpcError) {
    return NextResponse.json(
      { error: rpcError.message },
      { status: rpcError.message.includes("stock") ? 409 : 500 }
    );
  }

  if (typeof orderId === "string") {
    const emailResult = await sendOrderConfirmationEmail(orderId);
    if (!emailResult.ok) {
      console.error("Order confirmation email failed:", emailResult.error);
    }
  }

  return NextResponse.json({ orderId });
}
