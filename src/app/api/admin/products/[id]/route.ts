import { NextResponse } from "next/server";
import {
  adminProductUpdateSchema,
  parseJsonBody,
  parseParams,
  uuidSchema,
} from "@/lib/api-validation";
import { z } from "zod";
import { requireAdminApi } from "@/lib/supabase/admin-auth";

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

  const parsed = await parseJsonBody(request, adminProductUpdateSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const updates = parsed.data;

  const { data, error } = await guard.supabase
    .from("products")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ product: data });
}

export async function DELETE(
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

  const { error } = await guard.supabase.from("products").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
