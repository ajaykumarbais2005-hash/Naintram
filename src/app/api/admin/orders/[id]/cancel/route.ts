import { NextResponse } from "next/server";
import { parseParams, uuidSchema } from "@/lib/api-validation";
import { z } from "zod";
import { requireAdminApi } from "@/lib/supabase/admin-auth";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const parsedParams = parseParams(await params, z.object({ id: uuidSchema }));
  if ("error" in parsedParams) {
    return NextResponse.json({ error: parsedParams.error }, { status: 400 });
  }
  const { id } = parsedParams.data;
  const { data: order, error: orderError } = await guard.supabase
    .from("orders")
    .select("id,user_id,status,razorpay_payment_id,total")
    .eq("id", id)
    .maybeSingle();

  if (orderError || !order) {
    return NextResponse.json(
      { error: orderError?.message ?? "Order not found." },
      { status: orderError ? 500 : 404 }
    );
  }

  const { error: cancelError } = await guard.supabase.rpc("cancel_order", {
    p_order_id: id,
    p_user_id: order.user_id,
    p_admin: true,
  });
  if (cancelError) {
    return NextResponse.json({ error: cancelError.message }, { status: 400 });
  }

  if (!order.razorpay_payment_id) {
    return NextResponse.json({
      order: { id, status: "Cancelled" },
      refund: { skipped: true },
    });
  }

  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return NextResponse.json(
      {
        error: "Order cancelled, but Razorpay is not configured for refund.",
        order: { id, status: "Cancelled" },
      },
      { status: 503 }
    );
  }

  let refundResponse: Response;
  try {
    refundResponse = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(order.razorpay_payment_id)}/refund`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: Math.round(Number(order.total) * 100),
          notes: { order_id: id, reason: "Cancelled by NAINTRAM admin" },
        }),
      }
    );
  } catch {
    return NextResponse.json(
      {
        error: "Order cancelled, but refund API was unreachable.",
        order: { id, status: "Cancelled" },
      },
      { status: 502 }
    );
  }

  const refundData = (await refundResponse.json()) as {
    id?: string;
    error?: { description?: string };
  };
  if (!refundResponse.ok || !refundData.id) {
    return NextResponse.json(
      {
        error:
          refundData.error?.description ??
          "Order cancelled, but refund failed.",
        order: { id, status: "Cancelled" },
      },
      { status: 502 }
    );
  }

  const { data: refundedOrder, error: refundStatusError } = await guard.supabase
    .from("orders")
    .update({ status: "Refunded" })
    .eq("id", id)
    .select("id,status")
    .single();

  if (refundStatusError) {
    return NextResponse.json(
      {
        error: "Refund succeeded, but order status update failed.",
        refund_id: refundData.id,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    order: refundedOrder,
    refund: { id: refundData.id },
  });
}
