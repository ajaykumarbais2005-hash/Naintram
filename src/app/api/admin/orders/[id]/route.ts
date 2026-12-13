import { NextResponse } from "next/server";
import {
  adminOrderStatusSchema,
  parseJsonBody,
  parseParams,
  uuidSchema,
} from "@/lib/api-validation";
import { sendOrderStatusEmail } from "@/lib/email";
import { requireAdminApi } from "@/lib/supabase/admin-auth";
import type { OrderStatus } from "@/lib/supabase/types";
import { z } from "zod";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const parsedParams = parseParams(await params, z.object({ id: uuidSchema }));
  if ("error" in parsedParams) {
    return NextResponse.json({ error: parsedParams.error }, { status: 400 });
  }
  const { id } = parsedParams.data;

  const parsed = await parseJsonBody(request, adminOrderStatusSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const status = parsed.data.status as OrderStatus;
  const courierName = parsed.data.courier_name;
  const trackingUrl = parsed.data.tracking_url;

  if (
    status === "Shipped" &&
    (!courierName || !trackingUrl || !/^https?:\/\//i.test(trackingUrl))
  ) {
    return NextResponse.json(
      { error: "Courier name and a valid tracking URL are required when shipping." },
      { status: 400 }
    );
  }

  const { data, error } = await guard.supabase
    .from("orders")
    .update({
      status,
      ...(courierName ? { courier_name: courierName } : {}),
      ...(trackingUrl ? { tracking_url: trackingUrl } : {}),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const emailResult = await sendOrderStatusEmail(data.id, status);
  if (!emailResult.ok) {
    console.error("Order status email failed:", emailResult.error);
  }

  return NextResponse.json({ order: data });
}
