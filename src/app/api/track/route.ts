import { NextResponse } from "next/server";
import {
  parseJsonBody,
  trackOrderSchema,
} from "@/lib/api-validation";
import { createServiceClient } from "@/lib/supabase/service";
import { rateLimit } from "@/lib/rate-limit";

function normalizePhone(value: string): string {
  return value.replace(/\D/g, "");
}

export async function POST(request: Request) {
  const limit = rateLimit(request, "track-order", 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many tracking attempts." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  const parsed = await parseJsonBody(request, trackOrderSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const supabase = createServiceClient();
  const { data: order, error } = await supabase
    .from("orders")
    .select("id,status,courier_name,tracking_url,address,created_at")
    .eq("id", parsed.data.order_id)
    .maybeSingle();

  if (error || !order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const address = order.address as Record<string, string>;
  if (
    normalizePhone(address.phone ?? "") !== normalizePhone(parsed.data.phone)
  ) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const { data: history } = await supabase
    .from("order_status_history")
    .select("status,created_at")
    .eq("order_id", order.id)
    .order("created_at", { ascending: true });

  return NextResponse.json({
    order: {
      id: order.id,
      status: order.status,
      courierName: order.courier_name,
      trackingUrl: order.tracking_url,
      createdAt: order.created_at,
      timeline: history ?? [],
    },
  });
}
