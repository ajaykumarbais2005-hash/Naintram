import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { Suspense } from "react";
import { ShopCatalogClient } from "@/components/ShopCatalogClient";
import {
  fetchProductsFromCatalog,
  type CategoryFilter,
  type SortMode,
} from "@/lib/supabase/products";

export const metadata: Metadata = createPageMetadata({
  title: "Shop All",
  description:
    "Explore gender-neutral Indian apparel staples and botanical cosmetics.",
  path: "/shop",
});

async function ShopCatalogLoader({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; sort?: string }>;
}) {
  const resolved = await searchParams;
  const category: CategoryFilter =
    resolved.category === "clothing" || resolved.category === "cosmetics"
      ? resolved.category
      : "all";
  const query = resolved.q ?? "";
  const sort: SortMode =
    resolved.sort === "price-asc" || resolved.sort === "price-desc"
      ? resolved.sort
      : "featured";

  const { products, counts, source, error } = await fetchProductsFromCatalog({
    category,
    query,
    sort,
  });

  return (
    <ShopCatalogClient
      key={`${category}:${query}:${sort}`}
      products={products}
      counts={counts}
      category={category}
      initialQuery={query}
      sortMode={sort}
      source={source}
      errorMessage={error}
    />
  );
}

export default function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; sort?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-gutter-xl py-section font-body text-body-md text-on-surface-muted">
          Loading NAINTRAM catalog...
        </div>
      }
    >
      <ShopCatalogLoader searchParams={searchParams} />
    </Suspense>
  );
}
