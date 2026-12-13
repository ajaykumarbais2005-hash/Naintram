import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { Suspense } from "react";
import { ProductCard } from "@/components/ProductCard";
import { fetchProductsFromCatalog } from "@/lib/supabase/products";

export const metadata: Metadata = createPageMetadata({
  title: "Search",
  description: "Search NAINTRAM fashion and cosmetics.",
  path: "/search",
  noIndex: true,
});

async function SearchResults({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const query = q.trim();
  const { products, error } = await fetchProductsFromCatalog({ query });

  return (
    <div className="max-w-7xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-xl">
      <div className="pb-gutter-xl">
        <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
          Search the collection
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mt-gutter-xs">
          {query ? `Results for "${query}"` : "Search NAINTRAM"}
        </h1>
        <form action="/search" className="mt-gutter-lg flex gap-gutter-sm">
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search by name or category"
            className="w-full max-w-xl rounded-full border border-outline bg-surface-card px-gutter-md py-gutter-sm font-body text-body-md"
          />
          <button
            type="submit"
            className="rounded-full bg-primary text-on-primary px-gutter-lg py-gutter-sm font-body text-label-lg cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      {error && (
        <p role="alert" className="mb-gutter-lg font-body text-body-sm text-error">
          Unable to load search results: {error}
        </p>
      )}

      {!query ? (
        <p className="font-body text-body-md text-on-surface-muted">
          Enter a product name or category to begin.
        </p>
      ) : products.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-muted">
          No products found for &quot;{query}&quot;.
        </p>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg pb-section">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} showWishlistButton />
          ))}
        </section>
      )}
    </div>
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-gutter-md py-section font-body text-body-md text-on-surface-muted">
          Loading search results...
        </div>
      }
    >
      <SearchResults searchParams={searchParams} />
    </Suspense>
  );
}
