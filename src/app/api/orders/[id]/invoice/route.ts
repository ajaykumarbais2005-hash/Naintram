import { NextResponse } from "next/server";
import { z } from "zod";
import {
  parseParams,
  uuidSchema,
} from "@/lib/api-validation";
import { getAuthenticatedProfile } from "@/lib/supabase/admin-auth";
import {
  createInvoicePdf,
  type InvoiceOrder,
} from "@/lib/pdf";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { supabase, user, profile } = await getAuthenticatedProfile();
  if (!supabase || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = parseParams(await params, z.object({ id: uuidSchema }));
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*, products(name))")
    .eq("id", parsed.data.id)
    .maybeSingle<InvoiceOrder>();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }

  if (data.user_id !== user.id && profile?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const pdf = createInvoicePdf(data, {
    name: process.env.SELLER_NAME ?? "NAINTRAM",
    address:
      process.env.SELLER_ADDRESS ??
      "Bandra West, Mumbai and C-Scheme, Jaipur",
    gstin: process.env.SELLER_GSTIN ?? "GSTIN not configured",
    email: process.env.SELLER_EMAIL ?? "hello@naintram.in",
  });

  return new NextResponse(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="invoice-${data.id}.pdf"`,
      "Cache-Control": "no-store",
      "Content-Length": String(pdf.byteLength),
    },
  });
}
