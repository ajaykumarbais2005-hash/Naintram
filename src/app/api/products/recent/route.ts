import { NextResponse } from "next/server";
import { parseSearchParams, recentSchema } from "@/lib/api-validation";
import { fetchProductsFromCatalog } from "@/lib/supabase/products";

export async function GET(request: Request) {
  const parsed = parseSearchParams(request, recentSchema);
  if ("error" in parsed) {
    return NextResponse.json({ products: [] });
  }
  const normalized = parsed.data.ids;
  if (normalized.length === 0) {
    return NextResponse.json({ products: [] });
  }

  const { products, error } = await fetchProductsFromCatalog();
  if (error) {
    return NextResponse.json({ error }, { status: 500 });
  }

  return NextResponse.json({
    products: normalized
      .map((id) => products.find((product) => product.id === id))
      .filter(Boolean),
  });
}
