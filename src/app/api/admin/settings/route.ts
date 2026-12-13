import { NextResponse } from "next/server";
import { adminSettingsSchema, parseJsonBody } from "@/lib/api-validation";
import { requireAdminApi } from "@/lib/supabase/admin-auth";

export async function PATCH(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const parsed = await parseJsonBody(request, adminSettingsSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const threshold = parsed.data.low_stock_threshold;

  const { data, error } = await guard.supabase
    .from("admin_settings")
    .upsert(
      {
        key: "low_stock_threshold",
        value: threshold,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    )
    .select("key,value")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ setting: data });
}
