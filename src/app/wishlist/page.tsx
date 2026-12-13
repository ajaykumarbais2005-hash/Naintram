"use client";

import { Button } from "@/components/Button";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/data/catalog";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";

export default function WishlistPage() {
  const savedProducts = useWishlistStore((s) => s.items);
  const hasHydrated = useWishlistStore((s) => s.hasHydrated);
  const removeFromWishlist = useWishlistStore((s) => s.removeFromWishlist);
  const addItem = useCartStore((s) => s.addItem);

  const visibleProducts = hasHydrated ? savedProducts : [];

  const moveOneToBag = (product: Product, selectedVariant: string) => {
    const res = addItem(product, selectedVariant, 1);
    if (res.added > 0) {
      removeFromWishlist(product.id);
    }
  };

  const moveAllToBag = () => {
    visibleProducts.forEach((product) => {
      if (product.stock > 0) {
        const res = addItem(product, undefined, 1);
        if (res.added > 0) {
          removeFromWishlist(product.id);
        }
      }
    });
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-xl py-gutter-xl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md pb-gutter-xl">
        <div>
          <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
            Your Curated Selection
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mt-gutter-xs">
            Saved Edit
          </h1>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
            {visibleProducts.length}{" "}
            {visibleProducts.length === 1 ? "saved piece" : "saved pieces"}
          </span>
          {visibleProducts.length > 0 && (
            <Button type="button" variant="primary" size="md" onClick={moveAllToBag}>
              Move All to Bag
            </Button>
          )}
        </div>
      </div>

      {!hasHydrated ? (
        <div className="rounded-lg bg-surface-card p-gutter-xl shadow-soft font-body text-body-md text-on-surface-muted mb-section">
          Loading your Saved Edit...
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className="rounded-lg bg-surface-card p-gutter-xl shadow-soft text-center flex flex-col items-center gap-gutter-md mb-section">
          <p className="font-body text-body-md text-on-surface-muted">
            Your Saved Edit is empty. Tap the heart icon on any product in the Shop to save it
            here.
          </p>
          <Button href="/shop" variant="primary" size="md" className="px-gutter-xl">
            Explore Shop
          </Button>
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg pb-section items-stretch">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              showWishlistButton
              wishlistMode="remove"
              actionLabel="Move to Bag"
              onAction={moveOneToBag}
              onRemoveWishlist={removeFromWishlist}
            />
          ))}
        </section>
      )}
    </div>
  );
}
