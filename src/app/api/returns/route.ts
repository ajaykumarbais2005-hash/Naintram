import { NextResponse } from "next/server";
import {
  parseJsonBody,
  returnRequestSchema,
} from "@/lib/api-validation";
import { getAuthenticatedProfile } from "@/lib/supabase/admin-auth";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limit = rateLimit(request, "return-request", 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many return requests." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  const { supabase, user } = await getAuthenticatedProfile();
  if (!supabase || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = await parseJsonBody(request, returnRequestSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("id,status,created_at,user_id")
    .eq("id", parsed.data.order_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (orderError || !order) {
    return NextResponse.json({ error: "Order not eligible." }, { status: 409 });
  }

  const { data: deliveredHistory } = await supabase
    .from("order_status_history")
    .select("created_at")
    .eq("order_id", parsed.data.order_id)
    .eq("status", "Delivered")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const deliveredAt = new Date(
    deliveredHistory?.created_at ?? order.created_at
  ).getTime();
  if (
    order.status !== "Delivered" ||
    Date.now() - deliveredAt > 7 * 24 * 60 * 60 * 1000
  ) {
    return NextResponse.json(
      { error: "Return window has closed." },
      { status: 409 }
    );
  }

  const { data: item, error: itemError } = await supabase
    .from("order_items")
    .select("id, product_id, products(category)")
    .eq("id", parsed.data.order_item_id)
    .eq("order_id", parsed.data.order_id)
    .maybeSingle();

  if (itemError || !item) {
    return NextResponse.json(
      { error: "Order item not found." },
      { status: 409 }
    );
  }

  const category = item.products?.category;
  if (category === "cosmetics" && !parsed.data.unopened) {
    return NextResponse.json(
      { error: "Opened cosmetics cannot be returned." },
      { status: 409 }
    );
  }

  const { data: existing } = await supabase
    .from("return_requests")
    .select("id")
    .eq("order_item_id", parsed.data.order_item_id)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: "A request already exists for this item." },
      { status: 409 }
    );
  }

  const { data, error } = await supabase
    .from("return_requests")
    .insert({
      order_id: parsed.data.order_id,
      order_item_id: parsed.data.order_item_id,
      user_id: user.id,
      type: parsed.data.type,
      reason: parsed.data.reason,
      status: "requested",
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ request: data }, { status: 201 });
}
