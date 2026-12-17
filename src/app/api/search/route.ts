import { NextResponse } from "next/server";
import { parseSearchParams, searchSchema } from "@/lib/api-validation";
import { fetchProductsFromCatalog } from "@/lib/supabase/products";

export async function GET(request: Request) {
  const parsed = parseSearchParams(request, searchSchema);
  if ("error" in parsed) {
    return NextResponse.json({ products: [] });
  }
  const query = parsed.data.q;

  const { products, error } = await fetchProductsFromCatalog({ query });
  if (error) {
    return NextResponse.json({ error }, { status: 500 });
  }

  return NextResponse.json({
    products: products.slice(0, 6).map((product) => ({
      id: product.id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      price: product.price,
      image: product.image,
      stock: product.stock,
      variants: product.variants,
    })),
  });
}
