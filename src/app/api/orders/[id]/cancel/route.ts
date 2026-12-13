import { NextResponse } from "next/server";
import { parseParams, uuidSchema } from "@/lib/api-validation";
import { z } from "zod";
import { getAuthenticatedProfile } from "@/lib/supabase/admin-auth";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { supabase, user } = await getAuthenticatedProfile();
  if (!supabase || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsedParams = parseParams(await params, z.object({ id: uuidSchema }));
  if ("error" in parsedParams) {
    return NextResponse.json({ error: parsedParams.error }, { status: 400 });
  }
  const { id } = parsedParams.data;
  const { error } = await supabase.rpc("cancel_order", {
    p_order_id: id,
    p_user_id: user.id,
    p_admin: false,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ cancelled: true });
}
