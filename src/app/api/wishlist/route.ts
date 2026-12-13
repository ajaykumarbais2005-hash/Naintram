import { NextResponse } from "next/server";
import {
  emptySchema,
  parseJsonBody,
  parseSearchParams,
  wishlistDeleteSchema,
  wishlistPostSchema,
} from "@/lib/api-validation";
import { getAuthenticatedProfile } from "@/lib/supabase/admin-auth";
import { mapSupabaseRowToProduct } from "@/lib/supabase/products";
import type { ProductRow } from "@/lib/supabase/types";

export async function GET(request: Request) {
  parseSearchParams(request, emptySchema);
  const { supabase, user } = await getAuthenticatedProfile();
  if (!supabase || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("wishlist")
    .select("product_id, products(*)")
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const products = ((data ?? []) as unknown as Array<{ products: ProductRow | null }>)
    .map((row) => row.products)
    .filter((product): product is ProductRow => Boolean(product))
    .map(mapSupabaseRowToProduct);

  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedProfile();
  if (!supabase || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = await parseJsonBody(request, wishlistPostSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const productIds = parsed.data.product_ids;

  const rows = [...new Set(productIds)].map((product_id) => ({
    user_id: user.id,
    product_id,
  }));
  if (rows.length > 0) {
    const { error } = await supabase
      .from("wishlist")
      .upsert(rows, { onConflict: "user_id,product_id", ignoreDuplicates: true });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ merged: rows.length });
}

export async function DELETE(request: Request) {
  const { supabase, user } = await getAuthenticatedProfile();
  if (!supabase || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = parseSearchParams(request, wishlistDeleteSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const productId = parsed.data.product_id;

  const { error } = await supabase
    .from("wishlist")
    .delete()
    .eq("user_id", user.id)
    .eq("product_id", productId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ removed: true });
}
