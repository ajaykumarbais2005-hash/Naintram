import { NextResponse } from "next/server";
import {
  adminProductCreateSchema,
  emptySchema,
  parseJsonBody,
  parseSearchParams,
} from "@/lib/api-validation";
import { requireAdminApi } from "@/lib/supabase/admin-auth";

export async function GET(request: Request) {
  parseSearchParams(request, emptySchema);
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { data, error } = await guard.supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ products: data ?? [] });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const parsed = await parseJsonBody(request, adminProductCreateSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const {
    name,
    category,
    description,
    price,
    stock,
    sizes_or_shades: sizesOrShades,
    image_url: imageUrl,
  } = parsed.data;

  const { data, error } = await guard.supabase
    .from("products")
    .insert({
      name,
      category,
      description,
      price,
      sizes_or_shades: sizesOrShades,
      stock,
      image_url: imageUrl,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ product: data }, { status: 201 });
}
