import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import Image from "next/image";
import { HangerIcon, ShieldCheckIcon, SparkleLeafIcon } from "@/components/Icons";

export const metadata: Metadata = createPageMetadata({
  title: "Our Story",
  description:
    "Made in India. Made for every body. Gender-neutral tailoring and Indian botanical skincare.",
  path: "/about",
});

const VALUES = [
  {
    icon: HangerIcon,
    title: "Gender-Free Sizing",
    description:
      "Every tee, hoodie, and trouser is graded across XS–3XL for effortless drape on every silhouette.",
  },
  {
    icon: SparkleLeafIcon,
    title: "Indian Botanicals",
    description:
      "Formulated with kokum butter, Kashmiri saffron, and SPF protection—cruelty-free and zero white cast.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Small-Batch Craft",
    description:
      "Milled and stitched in partner workshops across Tiruppur, Jaipur, and Mumbai with fair wages.",
  },
];

export default function AboutPage() {
  return (
    <div className="max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-xl py-section flex flex-col gap-section">
      {/* Brand Story Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="lg:col-span-6 flex flex-col gap-gutter-md">
          <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
            Our Story
          </span>
          <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
            Made in India. Made for every body.
          </h1>
          <p className="font-body text-body-md md:text-body-lg text-on-surface-muted text-pretty">
            NAINTRAM was born from a simple conviction: clothing and skincare shouldn&apos;t ask
            who you are before they fit. We pair heavyweight Indian cottons and relaxed unisex
            tailoring with clean, climate-smart botanical beauty.
          </p>
        </div>
        <div className="lg:col-span-6">
          <div className="rounded-lg bg-surface-card p-gutter-sm shadow-soft">
            <Image
              src="/images/editorial_atelier.jpg"
              alt="NAINTRAM textiles and botanical ingredients"
              width={720}
              height={520}
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="w-full h-72 md:h-96 object-cover rounded-md"
            />
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        {VALUES.map(({ icon: Icon, title, description }) => (
          <article
            key={title}
            className="rounded-lg bg-surface-card p-gutter-xl shadow-soft flex flex-col gap-gutter-sm"
          >
            <span className="w-10 h-10 rounded-full bg-surface-tint text-on-surface inline-flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </span>
            <h2 className="font-headline text-headline-sm text-on-surface">{title}</h2>
            <p className="font-body text-body-md text-on-surface-muted">{description}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
