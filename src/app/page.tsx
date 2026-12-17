import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/Button";
import { ClayRevealHero } from "@/components/ClayRevealHero";
import { ArrowRightIcon } from "@/components/Icons";
import { ProductCard } from "@/components/ProductCard";
import { HOMEPAGE_BESTSELLERS } from "@/data/catalog";
import { fetchProductsFromCatalog } from "@/lib/supabase/products";

async function BestsellersGrid() {
  const { products, source } = await fetchProductsFromCatalog();
  const featured =
    source === "supabase" && products.length > 0
      ? products.slice(0, 4)
      : HOMEPAGE_BESTSELLERS;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md md:gap-gutter-lg items-stretch">
      {featured.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <ClayRevealHero />

      {/* Two Large Collection Cards */}
      <section className="max-w-7xl mx-auto px-gutter-md md:px-gutter-xl pb-gutter-xl md:pb-section">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md md:gap-gutter-xl items-stretch">
          <Link
            href="/shop?category=clothing"
            className="clay clay-tilt text-on-surface-card p-gutter-sm md:p-gutter-md flex md:flex-col items-center md:items-stretch gap-gutter-md h-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Image
              src="/images/cat_apparel.jpg"
              alt="The Everyday Edit unisex clothing collection"
              width={720}
              height={480}
              sizes="(min-width: 768px) 50vw, 96px"
              loading="lazy"
              className="w-24 h-24 md:w-full md:h-80 object-cover rounded-md shrink-0"
            />
            <div className="flex-1 flex items-center justify-between gap-gutter-md md:px-gutter-xs md:pb-gutter-xs">
              <div>
                <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
                  Clothing
                </span>
                <h2 className="font-headline text-headline-sm md:text-headline-md text-on-surface mt-gutter-xs">
                  The Everyday Edit
                </h2>
                <p className="font-body text-body-sm md:text-body-md text-on-surface-muted mt-gutter-xs">
                  Boxy 220 GSM tees, brushed fleece hoodies, and relaxed cotton-linen staples.
                </p>
              </div>
              <span className="inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 rounded-full bg-accent text-on-accent shrink-0">
                <ArrowRightIcon className="w-5 h-5" />
              </span>
            </div>
          </Link>

          <Link
            href="/shop?category=cosmetics"
            className="clay clay-tilt text-on-surface-card p-gutter-sm md:p-gutter-md flex md:flex-col items-center md:items-stretch gap-gutter-md h-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Image
              src="/images/cat_cosmetics.jpg"
              alt="The Glow Ritual cosmetics and skincare collection"
              width={720}
              height={480}
              sizes="(min-width: 768px) 50vw, 96px"
              loading="lazy"
              className="w-24 h-24 md:w-full md:h-80 object-cover rounded-md shrink-0"
            />
            <div className="flex-1 flex items-center justify-between gap-gutter-md md:px-gutter-xs md:pb-gutter-xs">
              <div>
                <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
                  Cosmetics
                </span>
                <h2 className="font-headline text-headline-sm md:text-headline-md text-on-surface mt-gutter-xs">
                  The Glow Ritual
                </h2>
                <p className="font-body text-body-sm md:text-body-md text-on-surface-muted mt-gutter-xs">
                  SPF lip balms, skin tint serum foundations, kajal, and daily skincare.
                </p>
              </div>
              <span className="inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 rounded-full bg-accent text-on-accent shrink-0">
                <ArrowRightIcon className="w-5 h-5" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Bestsellers Row of 4 Products */}
      <section className="max-w-7xl mx-auto px-gutter-md md:px-gutter-xl pb-gutter-xl md:pb-section">
        <div className="flex items-end justify-between gap-gutter-md mb-gutter-lg md:mb-gutter-xl">
          <div>
            <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
              Community Favorites
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mt-gutter-xs">
              Bestsellers
            </h2>
          </div>
          <Link
            href="/shop"
            className="font-body text-label-md md:text-label-lg text-on-surface underline underline-offset-4 hover:text-on-surface-muted"
          >
            View All Products
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md md:gap-gutter-lg items-stretch">
              {HOMEPAGE_BESTSELLERS.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          }
        >
          <BestsellersGrid />
        </Suspense>
      </section>

      {/* Brand Story Strip */}
      <section id="about" className="max-w-7xl mx-auto px-gutter-md md:px-gutter-xl pb-gutter-xl md:pb-section">
        <div className="rounded-lg bg-surface-card p-gutter-md md:p-gutter-xl shadow-soft grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg md:gap-gutter-xl items-center">
          <div className="lg:col-span-5">
            <Image
              src="/images/editorial_atelier.jpg"
              alt="NAINTRAM textiles and botanical skincare ingredients"
              width={640}
              height={460}
              sizes="(min-width: 1024px) 42vw, 100vw"
              loading="lazy"
              className="w-full h-56 md:h-72 object-cover rounded-md"
            />
          </div>
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
              Our Philosophy
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Made in India. Made for every body.
            </h2>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              Thoughtfully milled cottons, relaxed gender-free silhouettes, and clean botanical
              skincare formulated for Indian skin tones and climates.
            </p>
            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <Button href="/shop" variant="secondary" size="md">
                Explore the Edit
              </Button>
              <Link
                href="/about"
                className="font-body text-label-lg text-on-surface underline underline-offset-4 hover:text-on-surface-muted"
              >
                Read Our Story
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
