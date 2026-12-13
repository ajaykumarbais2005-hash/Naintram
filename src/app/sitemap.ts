import type { MetadataRoute } from "next";
import { fetchProductsFromCatalog } from "@/lib/supabase/products";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
  "https://naintram.in";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await fetchProductsFromCatalog();
  const staticPages = [
    "",
    "/shop",
    "/about",
    "/contact",
    "/shade-finder",
    "/privacy",
    "/terms",
    "/refund-policy",
    "/shipping-policy",
  ];

  return [
    ...staticPages.map((path) => ({
      url: `${siteUrl}${path}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.7,
    })),
    ...products.map((product) => ({
      url: `${siteUrl}/products/${product.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
