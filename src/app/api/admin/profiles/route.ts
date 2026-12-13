import { NextResponse } from "next/server";
import { emptySchema, parseSearchParams } from "@/lib/api-validation";
import { requireAdminApi } from "@/lib/supabase/admin-auth";

export async function GET(request: Request) {
  parseSearchParams(request, emptySchema);
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { data, error } = await guard.supabase
    .from("profiles")
    .select("id, name, phone, role, created_at, updated_at")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ profiles: data ?? [] });
}
