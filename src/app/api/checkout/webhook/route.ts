import { NextResponse } from "next/server";
import { emptySchema, parseSearchParams } from "@/lib/api-validation";
import {
  verifyRazorpaySignature,
  type CheckoutRequestRow,
} from "@/lib/checkout";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { createServiceClient } from "@/lib/supabase/service";
import { rateLimit } from "@/lib/rate-limit";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
      };
    };
  };
}

export async function POST(request: Request) {
  const limit = rateLimit(request, "checkout-webhook", 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many webhook requests." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }
  parseSearchParams(request, emptySchema);
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  const webhookSecret =
    process.env.RAZORPAY_WEBHOOK_SECRET ?? process.env.RAZORPAY_KEY_SECRET;

  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Razorpay webhook is not configured." },
      { status: 503 }
    );
  }

  if (!verifyRazorpaySignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json(
      { error: "Webhook signature verification failed." },
      { status: 400 }
    );
  }

  let payload: RazorpayWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid webhook JSON." }, { status: 400 });
  }

  if (payload.event !== "payment.captured") {
    return NextResponse.json({ received: true });
  }

  const paymentId = payload.payload?.payment?.entity?.id;
  const razorpayOrderId = payload.payload?.payment?.entity?.order_id;
  if (!paymentId || !razorpayOrderId) {
    return NextResponse.json(
      { error: "Missing payment or order ID." },
      { status: 400 }
    );
  }

  const supabase = createServiceClient();
  const { data: checkoutRequest, error: checkoutError } = await supabase
    .from("checkout_requests")
    .select("*")
    .eq("razorpay_order_id", razorpayOrderId)
    .maybeSingle<CheckoutRequestRow>();

  if (checkoutError) {
    return NextResponse.json(
      { error: "Unable to load the checkout request." },
      { status: 500 }
    );
  }

  if (!checkoutRequest) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const { data: orderId, error: rpcError } = await supabase.rpc("create_paid_order", {
    p_user_id: checkoutRequest.user_id,
    p_razorpay_order_id: razorpayOrderId,
    p_razorpay_payment_id: paymentId,
    p_address: checkoutRequest.address,
    p_items: checkoutRequest.items,
    p_coupon_code: checkoutRequest.coupon_code,
    p_expected_amount: checkoutRequest.amount,
  });

  if (rpcError) {
    return NextResponse.json({ error: rpcError.message }, { status: 500 });
  }

  if (typeof orderId === "string") {
    const emailResult = await sendOrderConfirmationEmail(orderId);
    if (!emailResult.ok) {
      console.error("Order confirmation email failed:", emailResult.error);
    }
  }

  return NextResponse.json({ received: true });
}
