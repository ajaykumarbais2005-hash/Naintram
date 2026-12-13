import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import {
  canCurrentUserReview,
  fetchProductDetail,
  fetchProductReviews,
} from "@/lib/supabase/products";
import { getAuthenticatedProfile } from "@/lib/supabase/admin-auth";
import { createPageMetadata } from "@/lib/metadata";

const BUILD_VALIDATION_SLUG = "__naintram_build_validation__";

export function generateStaticParams() {
  return [{ slug: BUILD_VALIDATION_SLUG }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await fetchProductDetail(slug);
  if (!product) {
    return { title: "Product Not Found — NAINTRAM" };
  }
  return {
    ...createPageMetadata({
      title: product.name,
      description: product.shortDesc,
      path: `/products/${slug}`,
      image: product.image,
    }),
  };
}

async function ProductDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === BUILD_VALIDATION_SLUG) {
    return (
      <div className="max-w-7xl mx-auto px-gutter-xl py-section font-body text-body-md text-on-surface-muted">
        Product unavailable.
      </div>
    );
  }

  const { product, related } = await fetchProductDetail(slug);
  if (!product) {
    notFound();
  }

  const { user } = await getAuthenticatedProfile();
  const reviewData = await fetchProductReviews(product.id);
  const canReview = user
    ? await canCurrentUserReview(product.id, user.id)
    : false;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.fullDesc,
    image: product.gallery,
    sku: product.id,
    brand: { "@type": "Brand", name: "NAINTRAM" },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: product.price,
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://naintram.in"}/products/${slug}`,
    },
    ...(reviewData.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: reviewData.averageRating.toFixed(1),
            reviewCount: reviewData.reviewCount,
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient
        product={product}
        relatedProducts={related}
        reviews={reviewData.reviews}
        averageRating={reviewData.averageRating}
        reviewCount={reviewData.reviewCount}
        canReview={canReview}
        isAuthenticated={Boolean(user)}
      />
    </>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-gutter-xl py-section font-body text-body-md text-on-surface-muted">
          Loading product details...
        </div>
      }
    >
      <ProductDetailLoader params={params} />
    </Suspense>
  );
}
