"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { SearchIcon } from "@/components/Icons";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/data/catalog";
import type { CategoryFilter, SortMode } from "@/lib/supabase/products";

export function ShopCatalogClient({
  products,
  counts,
  category,
  initialQuery,
  sortMode,
  source,
  errorMessage,
}: {
  products: Product[];
  counts: { all: number; clothing: number; cosmetics: number };
  category: CategoryFilter;
  initialQuery: string;
  sortMode: SortMode;
  source: "supabase" | "static";
  errorMessage: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(initialQuery);
  const [limit, setLimit] = useState(12);

  const tabs: { id: CategoryFilter; label: string }[] = [
    { id: "all", label: `All (${counts.all})` },
    { id: "clothing", label: `Clothing (${counts.clothing})` },
    { id: "cosmetics", label: `Cosmetics (${counts.cosmetics})` },
  ];

  const pushFilterUrl = (
    nextCategory: CategoryFilter,
    nextQuery: string,
    nextSort: SortMode
  ) => {
    const params = new URLSearchParams();
    if (nextCategory !== "all") params.set("category", nextCategory);
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextSort !== "featured") params.set("sort", nextSort);
    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/shop?${qs}` : "/shop", { scroll: false });
    });
  };

  // Also apply client instant filter on the current list while typing
  const qLower = query.trim().toLowerCase();
  const displayed = qLower
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(qLower) ||
          p.shortDesc.toLowerCase().includes(qLower) ||
          p.category.includes(qLower)
      )
    : products;

  const visible = qLower ? displayed : displayed.slice(0, limit);
  const remaining = displayed.length - visible.length;

  return (
    <div className="max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-xl py-gutter-xl">
      {/* Page Title & Filter Bar */}
      <section className="flex flex-col gap-gutter-lg pb-gutter-xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div>
            <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
              Unisex Fashion &amp; Skincare
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mt-gutter-xs">
              Shop All
            </h1>
          </div>

          <form
            className="flex flex-wrap items-center gap-gutter-sm"
            onSubmit={(e) => {
              e.preventDefault();
              pushFilterUrl(category, query, sortMode);
            }}
          >
            <label className="relative flex items-center w-full sm:w-64">
              <SearchIcon className="w-[18px] h-[18px] absolute left-gutter-md text-on-surface-muted pointer-events-none" />
              <input
                id="catalog-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search clothes & cosmetics..."
                aria-label="Search products"
                className="w-full rounded-full border border-outline bg-surface-card text-on-surface placeholder:text-on-surface-muted pl-11 pr-gutter-md py-gutter-sm font-body text-body-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>

            <label className="flex items-center gap-gutter-xs">
              <span className="sr-only">Sort products</span>
              <select
                aria-label="Sort products"
                value={sortMode}
                onChange={(e) =>
                  pushFilterUrl(category, query, e.target.value as SortMode)
                }
                className="rounded-full border border-outline bg-surface-card text-on-surface px-gutter-md py-gutter-sm font-body text-body-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </label>
          </form>
        </div>

        {/* Filter Tabs: All / Clothing / Cosmetics */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-xs">
          <div
            className="flex flex-wrap items-center gap-gutter-sm"
            role="tablist"
            aria-label="Product categories"
          >
            {tabs.map((tab) => {
              const selected = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setLimit(12);
                    pushFilterUrl(tab.id, query, sortMode);
                  }}
                  className={`rounded-full px-gutter-lg py-gutter-sm font-body text-label-lg transition-colors cursor-pointer ${
                    selected
                      ? "bg-highlight text-on-highlight"
                      : "border border-outline bg-transparent text-on-surface hover:bg-surface-card"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
            {isPending
              ? "Updating catalog..."
              : `Showing ${visible.length} of ${displayed.length} products (${source === "supabase" ? "Supabase" : "Demo Catalog"})`}
          </span>
        </div>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="mb-gutter-lg rounded-lg border border-error bg-error/10 p-gutter-md font-body text-body-sm text-error"
        >
          Unable to load products from Supabase: {errorMessage}
        </div>
      )}

      {/* 4-Column Product Grid */}
      {visible.length === 0 ? (
        <div className="rounded-lg bg-surface-card p-gutter-xl shadow-soft text-center font-body text-body-md text-on-surface-muted mb-section">
          {query.trim()
            ? `No products found matching "${query}". Try searching kurta, hoodie, serum, kajal, or lip balm.`
            : "No products found in this category yet."}
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md md:gap-gutter-lg pb-section items-stretch">
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} showWishlistButton />
          ))}
        </section>
      )}

      {remaining > 0 && (
        <div className="flex justify-center pb-section">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => setLimit((prev) => prev + 16)}
            className="px-gutter-xl"
          >
            Load More ({remaining} remaining)
          </Button>
        </div>
      )}
    </div>
  );
}
