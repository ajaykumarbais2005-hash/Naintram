"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  formatINR,
  getDefaultVariant,
  getVariantStock,
  type Product,
} from "@/data/catalog";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { Button } from "./Button";
import { CloseIcon, HeartIcon } from "./Icons";

export interface ProductCardProps {
  product: Product;
  showWishlistButton?: boolean;
  wishlistMode?: "toggle" | "remove";
  actionLabel?: string;
  onAction?: (product: Product, selectedVariant: string) => void;
  onRemoveWishlist?: (productId: string) => void;
}

export function ProductCard({
  product,
  showWishlistButton = true,
  wishlistMode = "toggle",
  actionLabel = "Add to Cart",
  onAction,
  onRemoveWishlist,
}: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const cartItems = useCartStore((s) => s.items);
  const cartHydrated = useCartStore((s) => s.hasHydrated);

  const wishlistItems = useWishlistStore((s) => s.items);
  const wishlistHydrated = useWishlistStore((s) => s.hasHydrated);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);
  const removeFromWishlist = useWishlistStore((s) => s.removeFromWishlist);

  const [selectedVariant, setSelectedVariant] = useState<string>(() =>
    getDefaultVariant(product)
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const liked =
    wishlistHydrated && wishlistItems.some((item) => item.id === product.id);

  const inCartQty = cartHydrated
    ? cartItems.reduce(
        (sum, item) =>
          item.productId === product.id && item.variant === selectedVariant
            ? sum + item.quantity
            : sum,
        0
      )
    : 0;

  const isOutOfStock = product.stock <= 0;
  const selectedVariantStock = getVariantStock(product, selectedVariant);
  const isVariantOutOfStock =
    selectedVariant.trim().length > 0 && selectedVariantStock <= 0;
  const isMaxedInCart =
    !isOutOfStock &&
    selectedVariantStock > 0 &&
    inCartQty >= selectedVariantStock;
  const requiresVariant =
    (product.sizes?.length ?? 0) > 1 ||
    (product.shades?.length ?? 0) > 1;
  const isVariantMissing = requiresVariant && !selectedVariant.trim();

  const handleAction = () => {
    if (
      isOutOfStock ||
      isVariantOutOfStock ||
      isMaxedInCart ||
      isVariantMissing
    )
      return;

    if (onAction) {
      onAction(product, selectedVariant);
      setFeedback("Added");
      window.setTimeout(() => setFeedback(null), 1200);
      return;
    }

    const res = addItem(product, selectedVariant, 1);
    if (res.added > 0) {
      setFeedback("Added");
    } else if (res.reason) {
      setFeedback(res.reason);
    }
    window.setTimeout(() => setFeedback(null), 1200);
  };

  const handleWishlistClick = () => {
    if (wishlistMode === "remove") {
      if (onRemoveWishlist) {
        onRemoveWishlist(product.id);
      } else {
        removeFromWishlist(product.id);
      }
      return;
    }
    toggleWishlist(product);
  };

  return (
    <article className="clay text-on-surface-card p-gutter-md flex flex-col justify-between gap-gutter-md h-full">
      <div className="flex flex-col gap-gutter-sm">
        <div className="relative">
          <Link
            href={`/products/${product.slug}`}
            className="block overflow-hidden rounded-md bg-surface-tint"
          >
            <Image
              src={product.image}
              alt={product.name}
              width={480}
              height={480}
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
              loading="lazy"
              className={`w-full h-60 object-cover rounded-md transition-transform duration-surface-enter ease-surface-enter hover:scale-[1.02] ${
                isOutOfStock ? "opacity-75" : ""
              }`}
            />
          </Link>

          {isOutOfStock ? (
            <span className="absolute top-gutter-sm left-gutter-sm rounded-full bg-primary text-on-primary px-gutter-sm py-gutter-xs font-body text-label-md">
              Out of stock
            </span>
          ) : (
            product.bestseller && (
              <span className="absolute top-gutter-sm left-gutter-sm rounded-full bg-highlight text-on-highlight px-gutter-sm py-gutter-xs font-body text-label-md">
                Bestseller
              </span>
            )
          )}

          {showWishlistButton && (
            <button
              type="button"
              onClick={handleWishlistClick}
              aria-label={
                wishlistMode === "remove"
                  ? `Remove ${product.name} from saved`
                  : liked
                    ? `Remove ${product.name} from saved`
                    : `Save ${product.name}`
              }
              className={`clay-pill clay-press absolute top-gutter-sm right-gutter-sm w-9 h-9 inline-flex items-center justify-center transition-colors duration-state-change ease-state-change cursor-pointer ${
                wishlistMode === "remove"
                  ? "bg-surface-card text-on-surface hover:bg-primary hover:text-on-primary"
                  : liked
                    ? "bg-accent text-on-accent"
                    : "bg-surface-card text-rose-mid hover:bg-surface-tint"
              }`}
            >
              {wishlistMode === "remove" ? (
                <CloseIcon className="w-4 h-4" />
              ) : (
                <HeartIcon filled={liked} className="w-[18px] h-[18px]" />
              )}
            </button>
          )}
        </div>

        <h3 className="font-headline text-headline-sm text-on-surface pt-gutter-xs">
          <Link href={`/products/${product.slug}`} className="hover:underline">
            {product.name}
          </Link>
        </h3>

        {(product.reviewCount ?? 0) > 0 && (
          <p
            className="font-body text-label-md text-on-surface-muted"
            aria-label={`${product.averageRating?.toFixed(1)} out of 5 from ${product.reviewCount} reviews`}
          >
            <span className="text-primary">★</span>{" "}
            {product.averageRating?.toFixed(1)} ({product.reviewCount})
          </p>
        )}

        <p className="font-body text-body-sm text-on-surface-muted">{product.shortDesc}</p>

        {/* Quick Size / Shade Picker */}
        {!isOutOfStock && product.sizes && product.sizes.length > 1 && (
          <div className="flex flex-wrap gap-1 pt-gutter-xs" aria-label={`Select size for ${product.name}`}>
            {product.sizes.slice(0, 5).map((size) => {
              const active = selectedVariant === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedVariant(size)}
                  className={`clay-pill clay-press px-2 py-0.5 font-body text-label-sm transition-colors cursor-pointer ${
                    active
                      ? "bg-primary text-on-primary"
                      : "bg-surface-card text-on-surface hover:bg-surface-tint"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        )}

        {!isOutOfStock && product.shades && product.shades.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-gutter-xs" aria-label={`Select shade for ${product.name}`}>
            {product.shades.slice(0, 4).map((shade) => {
              const active = selectedVariant === shade.name;
              return (
                <button
                  key={shade.name}
                  type="button"
                  title={shade.name}
                  aria-label={`Shade ${shade.name}`}
                  onClick={() => setSelectedVariant(shade.name)}
                  className={`clay-pill clay-press inline-flex items-center gap-1 px-2 py-0.5 font-body text-label-sm transition-colors cursor-pointer ${
                    active
                      ? "bg-primary text-on-primary"
                      : "bg-surface-card text-on-surface hover:bg-surface-tint"
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-outline-subtle shrink-0"
                    style={{ backgroundColor: shade.hex }}
                  />
                  <span className="truncate max-w-20">{shade.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
        <span className="font-body text-title-md text-on-surface tabular-nums">
          {formatINR(product.price)}
        </span>
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={
            isOutOfStock ||
            isVariantOutOfStock ||
            isMaxedInCart ||
            isVariantMissing
          }
          onClick={handleAction}
        >
          {isOutOfStock || isVariantOutOfStock
            ? "Out of stock"
            : isMaxedInCart
              ? "Max in Bag"
              : isVariantMissing
                ? product.sizes && product.sizes.length > 1
                  ? "Select Size"
                  : "Select Shade"
                : feedback ?? actionLabel}
        </Button>
      </footer>
    </article>
  );
}
