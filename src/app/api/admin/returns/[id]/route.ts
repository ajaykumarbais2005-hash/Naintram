import { NextResponse } from "next/server";
import { z } from "zod";
import {
  parseJsonBody,
  parseParams,
  returnStatusSchema,
  uuidSchema,
} from "@/lib/api-validation";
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

  const parsed = await parseJsonBody(request, returnStatusSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { data, error } = await guard.supabase
    .from("return_requests")
    .update({ status: parsed.data.status })
    .eq("id", parsedParams.data.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ request: data });
}
