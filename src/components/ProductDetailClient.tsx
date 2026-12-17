"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { BagIcon, CloseIcon, HeartIcon } from "@/components/Icons";
import { ProductCard } from "@/components/ProductCard";
import {
  formatINR,
  getVariantStock,
  type Product,
} from "@/data/catalog";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import type { ReviewRow } from "@/lib/supabase/types";

const SIZE_CHART_DATA = [
  { size: "XS", in: ['38"', '18.5"', '26.5"'], cm: ["96.5 cm", "47 cm", "67 cm"] },
  { size: "S", in: ['40"', '19.5"', '27.5"'], cm: ["101.5 cm", "49.5 cm", "70 cm"] },
  { size: "M", in: ['42"', '20.5"', '28.5"'], cm: ["106.5 cm", "52 cm", "72.5 cm"] },
  { size: "L", in: ['44"', '21.5"', '29.5"'], cm: ["112 cm", "54.5 cm", "75 cm"] },
  { size: "XL", in: ['46"', '22.5"', '30.5"'], cm: ["117 cm", "57 cm", "77.5 cm"] },
  { size: "2XL", in: ['48"', '23.5"', '31.5"'], cm: ["122 cm", "59.5 cm", "80 cm"] },
  { size: "3XL", in: ['50"', '24.5"', '32.5"'], cm: ["127 cm", "62 cm", "82.5 cm"] },
];

export function ProductDetailClient({
  product,
  relatedProducts,
  reviews,
  averageRating,
  reviewCount,
  canReview,
  isAuthenticated,
}: {
  product: Product;
  relatedProducts: Product[];
  reviews: ReviewRow[];
  averageRating: number;
  reviewCount: number;
  canReview: boolean;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const cartItems = useCartStore((s) => s.items);
  const cartHydrated = useCartStore((s) => s.hasHydrated);

  const wishlistItems = useWishlistStore((s) => s.items);
  const wishlistHydrated = useWishlistStore((s) => s.hasHydrated);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);

  const [activeImage, setActiveImage] = useState(product.gallery[0] ?? product.image);
  const [selectedSize, setSelectedSize] = useState(
    product.sizes?.length === 1 ? product.sizes[0] : ""
  );
  const [selectedShade, setSelectedShade] = useState(
    product.shades?.length === 1 ? product.shades[0].name : ""
  );
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [unit, setUnit] = useState<"in" | "cm">("in");
  const [pincode, setPincode] = useState("");
  const [pincodeStatus, setPincodeStatus] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);

  const selectedVariant =
    product.category === "clothing" ? selectedSize : selectedShade;

  const liked =
    wishlistHydrated && wishlistItems.some((item) => item.id === product.id);

  const alreadyInCartQty = cartHydrated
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
  const displayStock = selectedVariant
    ? selectedVariantStock
    : product.stock;
  const remainingStock = Math.max(
    0,
    selectedVariantStock - alreadyInCartQty
  );
  const isVariantOutOfStock =
    selectedVariant.trim().length > 0 && selectedVariantStock <= 0;
  const isMaxedInCart =
    selectedVariantStock > 0 && remainingStock === 0;
  const clampedQuantity = Math.max(1, Math.min(quantity, Math.max(1, remainingStock)));
  const isVariantMissing =
    product.category === "clothing"
      ? (product.sizes?.length ?? 0) > 1 && !selectedSize
      : (product.shades?.length ?? 0) > 1 && !selectedShade;

  useEffect(() => {
    let cancelled = false;
    try {
      const raw = window.localStorage.getItem("naintram-recently-viewed");
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      const ids = [product.id, ...parsed.filter((id) => id !== product.id)].slice(0, 8);
      window.localStorage.setItem("naintram-recently-viewed", JSON.stringify(ids));

      fetch(`/api/products/recent?ids=${encodeURIComponent(ids.join(","))}`)
        .then((response) => response.json())
        .then((data: { products?: Product[] }) => {
          if (!cancelled) {
            setRecentProducts(
              (data.products ?? []).filter((item) => item.id !== product.id)
            );
          }
        })
        .catch(() => undefined);
    } catch {
      // Recently viewed is optional when localStorage is unavailable.
    }

    return () => {
      cancelled = true;
    };
  }, [product.id]);

  const handlePincodeCheck = async () => {
    setPincodeStatus(null);
    try {
      const response = await fetch("/api/pincode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pincode }),
      });
      const data = (await response.json()) as {
        serviceable?: boolean;
        city?: string;
        error?: string;
      };
      setPincodeStatus(
        response.ok && data.serviceable
          ? `Serviceable${data.city ? ` — ${data.city}` : ""}`
          : data.error ?? "PIN code is not serviceable."
      );
    } catch {
      setPincodeStatus("Unable to check PIN code serviceability.");
    }
  };

  const handleReviewSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setReviewError(null);
    setReviewSuccess(false);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: product.id,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setReviewError(data.error ?? "Unable to submit review.");
        return;
      }
      setReviewSuccess(true);
      setReviewComment("");
      router.refresh();
    } catch {
      setReviewError("Unable to submit review.");
    }
  };

  const handleAddToCart = () => {
    if (
      isOutOfStock ||
      isVariantOutOfStock ||
      isMaxedInCart ||
      isVariantMissing
    )
      return;

    const variant =
      product.category === "clothing"
        ? selectedSize || "One Size"
        : selectedShade || "Standard";

    const result = addItem(product, variant, clampedQuantity);
    if (result.added > 0) {
      setFeedback(`Added ${result.added} to Bag`);
      setQuantity(1);
    } else if (result.reason) {
      setFeedback(result.reason);
    }
    window.setTimeout(() => setFeedback(null), 1600);
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-xl py-gutter-xl">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm mb-gutter-lg">
        <Link href="/shop" className="font-body text-body-sm text-on-surface-muted hover:text-on-surface">
          Shop
        </Link>
        <span className="text-on-surface-muted">/</span>
        <Link
          href={`/shop?category=${product.category}`}
          className="font-body text-body-sm text-on-surface-muted hover:text-on-surface capitalize"
        >
          {product.category}
        </Link>
        <span className="text-on-surface-muted">/</span>
        <span className="font-body text-body-sm text-on-surface">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl pb-section items-start">
        {/* Large Image Gallery */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-md">
          <div className="clay p-gutter-sm">
            <Image
              src={activeImage}
              alt={product.name}
              width={800}
              height={800}
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className={`w-full h-80 md:h-[520px] object-cover rounded-md ${
                isOutOfStock ? "opacity-80" : ""
              }`}
            />
          </div>
          <div className="grid grid-cols-3 gap-gutter-md">
            {product.gallery.map((imgSrc, idx) => {
              const isSelected = activeImage === imgSrc;
              return (
                <button
                  key={`${imgSrc}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(imgSrc)}
                  className={`clay clay-press p-gutter-xs cursor-pointer transition-colors ${
                    isSelected ? "border border-outline" : "border border-transparent"
                  }`}
                >
                  <Image
                    src={imgSrc}
                    alt={`${product.name} view ${idx + 1}`}
                    width={240}
                    height={160}
                    sizes="(min-width: 1024px) 16vw, 33vw"
                    loading="lazy"
                    className="w-full h-24 object-cover rounded-md"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Details */}
        <div className="clay lg:col-span-6 p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-sm">
              {product.bestseller && !isOutOfStock ? (
                <span className="rounded-full bg-highlight text-on-highlight px-gutter-sm py-gutter-xs font-body text-label-md">
                  Bestseller
                </span>
              ) : (
                <span className="rounded-full bg-surface-tint text-on-surface px-gutter-sm py-gutter-xs font-body text-label-md capitalize">
                  {product.category}
                </span>
              )}

              {isOutOfStock ? (
                <span className="inline-flex items-center gap-gutter-xs rounded-full bg-error/10 px-gutter-sm py-0.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-error" />
                  <span className="font-body text-label-md text-error font-semibold">
                    Out of stock
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-gutter-xs">
                  <span className="w-2.5 h-2.5 rounded-full bg-highlight" />
                  <span className="font-body text-label-md text-on-surface tabular-nums">
                    In Stock ({displayStock} available)
                  </span>
                </span>
              )}
            </div>

            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mt-gutter-xs">
              {product.name}
            </h1>
            {reviewCount > 0 && (
              <p className="font-body text-label-md text-on-surface-muted">
                <span className="text-primary">★</span>{" "}
                {averageRating.toFixed(1)} ({reviewCount} reviews)
              </p>
            )}
            <span className="font-body text-headline-sm text-on-surface tabular-nums">
              {formatINR(product.price)}
            </span>
          </div>

          <p className="font-body text-body-md text-on-surface-muted text-pretty">
            {product.fullDesc}
          </p>

          {/* Apparel Size Selector */}
          {product.sizes && product.sizes.length > 0 && (
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-label-lg text-on-surface">
                  Size: <strong className="font-semibold">{selectedSize}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="font-body text-body-sm text-on-surface-muted underline hover:text-on-surface transition-colors cursor-pointer"
                >
                  Unisex Size Guide
                </button>
              </div>
              <div className="flex flex-wrap gap-gutter-xs">
                {product.sizes.map((size) => {
                  const selected = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => setSelectedSize(size)}
                      className={`clay-pill clay-press px-gutter-md py-gutter-xs font-body text-label-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        selected
                          ? "bg-primary text-on-primary"
                          : "bg-surface-card text-on-surface hover:bg-surface-tint"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Cosmetics Shade Selector */}
          {product.shades && product.shades.length > 0 && (
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <span className="font-body text-label-lg text-on-surface shrink-0">
                  Shade: <strong className="font-semibold">{selectedShade}</strong>
                </span>
                <Link
                  href="/shade-finder"
                  className="font-body text-body-sm text-on-surface-muted underline hover:text-on-surface"
                >
                  Find Your Shade ({product.shades.length} shades)
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                {product.shades.map((shade) => {
                  const selected = selectedShade === shade.name;
                  return (
                    <button
                      key={shade.name}
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => setSelectedShade(shade.name)}
                      className={`clay-pill clay-press inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs font-body text-label-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        selected
                          ? "bg-primary text-on-primary"
                          : "bg-surface-card text-on-surface hover:bg-surface-tint"
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full border ${
                          selected ? "border-surface-card" : "border-outline-subtle"
                        }`}
                        style={{ backgroundColor: shade.hex }}
                      />
                      <span>{shade.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity Stepper & Add to Cart */}
          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
            <div className="clay-inset inline-flex items-center px-gutter-xs py-gutter-xs">
              <button
                type="button"
                disabled={
                  isOutOfStock ||
                  isVariantOutOfStock ||
                  clampedQuantity <= 1
                }
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="clay-pill clay-press w-9 h-9 inline-flex items-center justify-center text-on-surface hover:bg-surface-tint font-body text-title-md cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                −
              </button>
              <span className="w-10 text-center font-body text-label-lg text-on-surface tabular-nums">
                {isOutOfStock ? 0 : clampedQuantity}
              </span>
              <button
                type="button"
                disabled={
                  isOutOfStock ||
                  isVariantOutOfStock ||
                  clampedQuantity >= remainingStock
                }
                onClick={() =>
                  setQuantity((q) => Math.min(Math.max(1, remainingStock), q + 1))
                }
                aria-label="Increase quantity"
                className="clay-pill clay-press w-9 h-9 inline-flex items-center justify-center text-on-surface hover:bg-surface-tint font-body text-title-md cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                +
              </button>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              disabled={
                isOutOfStock ||
                isVariantOutOfStock ||
                isMaxedInCart ||
                isVariantMissing
              }
              onClick={handleAddToCart}
              className="flex-1"
            >
              <BagIcon className="w-5 h-5" />
              <span className="tabular-nums">
                {isOutOfStock || isVariantOutOfStock
                  ? "Out of stock"
                  : isMaxedInCart
                    ? `Max Stock in Bag (${selectedVariantStock})`
                    : isVariantMissing
                      ? product.category === "clothing"
                        ? "Select a Size"
                        : "Select a Shade"
                      : feedback ??
                        `Add to Cart — ${formatINR(product.price * clampedQuantity)}`}
              </span>
            </Button>

            <Button
              type="button"
              variant="icon"
              onClick={() => toggleWishlist(product)}
              aria-label={liked ? "Remove from saved" : "Save item"}
              className={liked ? "bg-accent text-on-accent" : ""}
            >
              <HeartIcon filled={liked} className="w-5 h-5" />
            </Button>
          </div>

          {!isOutOfStock && alreadyInCartQty > 0 && (
            <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
              {alreadyInCartQty} in your bag · {remainingStock} remaining in stock
            </p>
          )}

          <div className="border-t border-outline-subtle pt-gutter-lg flex flex-col gap-gutter-sm">
            <span className="font-body text-label-lg text-on-surface">
              Check PIN code serviceability
            </span>
            <div className="flex gap-gutter-sm">
              <input
                type="text"
                inputMode="numeric"
                value={pincode}
                onChange={(event) => {
                  setPincode(event.target.value);
                  setPincodeStatus(null);
                }}
                placeholder="6-digit PIN code"
                className="clay-inset w-full px-gutter-md py-gutter-sm font-body text-body-sm"
              />
              <button
                type="button"
                onClick={handlePincodeCheck}
                className="clay-pill clay-press px-gutter-md py-gutter-sm font-body text-label-md"
              >
                Check
              </button>
            </div>
            {pincodeStatus && (
              <p className="font-body text-body-sm text-on-surface-muted">
                {pincodeStatus}
              </p>
            )}
          </div>

          {/* Specifications */}
          <div className="border-t border-outline-subtle pt-gutter-lg flex flex-col gap-gutter-sm">
            {product.specs.map((spec) => (
              <div key={spec.label} className="flex items-center justify-between gap-gutter-md">
                <span className="font-body text-label-md text-on-surface-muted">{spec.label}</span>
                <span className="font-body text-body-sm text-on-surface text-right">
                  {spec.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {recentProducts.length > 0 && (
        <section className="pb-section">
          <h2 className="font-headline text-headline-md text-on-surface mb-gutter-lg">
            Recently viewed
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {recentProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      <section className="clay pb-section p-gutter-lg md:p-gutter-xl">
        <h2 className="font-headline text-headline-md text-on-surface">
          Reviews &amp; ratings
        </h2>
        {reviewCount > 0 ? (
          <p className="font-body text-body-sm text-on-surface-muted mt-gutter-xs">
            Average <strong>{averageRating.toFixed(1)} / 5</strong> from {reviewCount} reviews
          </p>
        ) : (
          <p className="font-body text-body-sm text-on-surface-muted mt-gutter-xs">
            No reviews yet.
          </p>
        )}

        {canReview ? (
          <form onSubmit={handleReviewSubmit} className="mt-gutter-lg flex flex-col gap-gutter-sm">
            <label className="font-body text-label-md text-on-surface">
              Rating
              <select
                value={reviewRating}
                onChange={(event) => setReviewRating(Number(event.target.value))}
                className="clay-inset ml-gutter-sm px-gutter-sm py-gutter-xs"
              >
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating} stars
                  </option>
                ))}
              </select>
            </label>
            <textarea
              value={reviewComment}
              onChange={(event) => setReviewComment(event.target.value)}
              placeholder="Share your experience..."
              maxLength={1000}
              className="clay-inset px-gutter-md py-gutter-sm font-body text-body-sm"
            />
            <Button type="submit" variant="primary" size="sm" className="w-fit">
              Submit review
            </Button>
          </form>
        ) : (
          <p className="mt-gutter-lg font-body text-body-sm text-on-surface-muted">
            {isAuthenticated
              ? "Only customers with a delivered order for this product can review."
              : "Sign in and purchase this product to leave a review."}
          </p>
        )}
        {reviewError && <p role="alert" className="font-body text-body-sm text-error mt-gutter-sm">{reviewError}</p>}
        {reviewSuccess && <p role="status" className="font-body text-body-sm text-on-surface mt-gutter-sm">Review submitted.</p>}

        <div className="mt-gutter-lg flex flex-col gap-gutter-md">
          {reviews.map((review) => (
            <article key={review.id} className="border-t border-outline-subtle pt-gutter-md">
              <p className="font-body text-label-md text-on-surface">
                {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
              </p>
              {review.comment && (
                <p className="font-body text-body-sm text-on-surface-muted mt-gutter-xs">
                  {review.comment}
                </p>
              )}
              <p className="font-body text-label-sm text-on-surface-muted mt-gutter-xs">
                Verified customer · {new Date(review.created_at).toLocaleDateString("en-IN")}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* You May Also Like Row */}
      {relatedProducts.length > 0 && (
        <section className="pb-section">
          <h2 className="font-headline text-headline-md text-on-surface mb-gutter-lg">
            You may also like
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Unisex Size Guide & Fit Modal */}
      {sizeGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="size-guide-title"
          className="fixed inset-0 z-50 bg-primary/70 flex items-center justify-center p-gutter-md"
        >
          <div className="w-full max-w-2xl rounded-lg bg-surface-card text-on-surface p-gutter-lg md:p-gutter-xl shadow-soft flex flex-col gap-gutter-lg">
            <div className="flex items-start justify-between gap-gutter-md">
              <div>
                <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
                  Unisex Apparel Sizing
                </span>
                <h2 id="size-guide-title" className="font-headline text-headline-md text-on-surface mt-gutter-xs">
                  Unisex Size Guide &amp; Fit
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Close size guide"
                className="w-10 h-10 rounded-full border border-outline inline-flex items-center justify-center text-on-surface hover:bg-surface-tint transition-colors cursor-pointer"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <p className="font-body text-body-sm text-on-surface-muted">
                Garment measurements taken flat. Relaxed, boxy unisex silhouette.
              </p>
              <div className="inline-flex rounded-full border border-outline p-0.5 bg-surface-tint">
                <button
                  type="button"
                  onClick={() => setUnit("in")}
                  className={`rounded-full px-gutter-md py-gutter-xs font-body text-label-md cursor-pointer ${
                    unit === "in" ? "bg-primary text-on-primary" : "text-on-surface"
                  }`}
                >
                  Inches
                </button>
                <button
                  type="button"
                  onClick={() => setUnit("cm")}
                  className={`rounded-full px-gutter-md py-gutter-xs font-body text-label-md cursor-pointer ${
                    unit === "cm" ? "bg-primary text-on-primary" : "text-on-surface"
                  }`}
                >
                  cm
                </button>
              </div>
            </div>

            <div className="rounded-md border border-outline-subtle overflow-hidden">
              <table className="w-full text-left font-body text-body-sm tabular-nums">
                <thead className="bg-surface-tint text-on-surface">
                  <tr>
                    <th className="px-gutter-md py-gutter-sm font-medium">Size</th>
                    <th className="px-gutter-md py-gutter-sm font-medium">Chest</th>
                    <th className="px-gutter-md py-gutter-sm font-medium">Shoulder</th>
                    <th className="px-gutter-md py-gutter-sm font-medium">Length</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-subtle">
                  {SIZE_CHART_DATA.map((row) => (
                    <tr key={row.size} className={row.size === "M" ? "bg-surface-tint" : ""}>
                      <td className="px-gutter-md py-gutter-sm font-medium">{row.size}</td>
                      <td className="px-gutter-md py-gutter-sm">{row[unit][0]}</td>
                      <td className="px-gutter-md py-gutter-sm">{row[unit][1]}</td>
                      <td className="px-gutter-md py-gutter-sm">{row[unit][2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-md bg-surface-tint p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-on-surface">Fit Notes</span>
              <p className="font-body text-body-sm text-on-surface-muted">
                Designed with a relaxed drop shoulder for every body. Take your usual size for an easy drape, size down one for a closer fit, or size up one for an oversized silhouette.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
