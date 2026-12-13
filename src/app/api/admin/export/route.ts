import { NextResponse } from "next/server";
import { exportSchema, parseSearchParams } from "@/lib/api-validation";
import { requireAdminApi } from "@/lib/supabase/admin-auth";
import { createServiceClient } from "@/lib/supabase/service";

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function csv(rows: unknown[][]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

export async function GET(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const parsed = parseSearchParams(request, exportSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const type = parsed.data.type;

  let rows: unknown[][] = [];
  const filename = `${type}.csv`;

  if (type === "orders") {
    const { data, error } = await guard.supabase
      .from("orders")
      .select("id,user_id,total,status,created_at,coupon_code,discount,shipping")
      .order("created_at", { ascending: false });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    rows = [
      ["Order ID", "Customer ID", "Total", "Status", "Created", "Coupon", "Discount", "Shipping"],
      ...(data ?? []).map((row) => [
        row.id,
        row.user_id,
        row.total,
        row.status,
        row.created_at,
        row.coupon_code,
        row.discount,
        row.shipping,
      ]),
    ];
  } else if (type === "inventory") {
    const { data, error } = await guard.supabase
      .from("products")
      .select("id,name,category,price,stock,created_at")
      .order("name", { ascending: true });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    rows = [
      ["Product ID", "Name", "Category", "Price", "Stock", "Created"],
      ...(data ?? []).map((row) => [
        row.id,
        row.name,
        row.category,
        row.price,
        row.stock,
        row.created_at,
      ]),
    ];
  } else {
    const { data, error } = await guard.supabase
      .from("profiles")
      .select("id,name,phone,role,created_at")
      .order("created_at", { ascending: false });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const service = createServiceClient();
    const customerRows = await Promise.all(
      (data ?? []).map(async (profile) => {
        const { data: authData } = await service.auth.admin.getUserById(profile.id);
        return [
          profile.id,
          profile.name,
          authData.user?.email ?? "",
          profile.phone,
          profile.role,
          profile.created_at,
        ];
      })
    );
    rows = [
      ["Customer ID", "Name", "Email", "Phone", "Role", "Created"],
      ...customerRows,
    ];
  }

  return new NextResponse(csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
