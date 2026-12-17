import {
  getShadeHex,
  PRODUCTS,
  slugify,
  type Product,
  type ProductCategory,
} from "@/data/catalog";
import { createClient, isSupabaseServerConfigured } from "./server";
import { createServiceClient } from "./service";
import type { ProductRow, ProductVariantRow, ReviewRow } from "./types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SortMode = "featured" | "price-asc" | "price-desc";
export type CategoryFilter = "all" | ProductCategory;

export function mapSupabaseRowToProduct(row: ProductRow): Product {
  const defaultImg =
    row.category === "clothing"
      ? "/images/cat_apparel.jpg"
      : "/images/cat_cosmetics.jpg";
  const image = row.image_url || defaultImg;
  const variantRows = Array.isArray(row.product_variants)
    ? row.product_variants
    : [];
  const variants = variantRows.map((variant) => ({
    sizeOrShade: variant.size_or_shade,
    stock: Number(variant.stock),
    sku: variant.sku,
  }));
  const optionNames = variants.map((variant) => variant.sizeOrShade);
  const stock = variants.reduce(
    (sum, variant) => sum + variant.stock,
    0
  );
  const reviewRatings = Array.isArray(row.reviews)
    ? row.reviews.map((review) => Number(review.rating))
    : [];
  const averageRating =
    reviewRatings.length > 0
      ? reviewRatings.reduce((sum, rating) => sum + rating, 0) /
        reviewRatings.length
      : 0;

  return {
    id: row.id,
    slug: row.id,
    name: row.name,
    price: Number(row.price),
    shortDesc: row.description,
    fullDesc: row.description,
    category: row.category,
    image,
    gallery: [
      image,
      row.category === "clothing"
        ? "/images/cat_apparel.jpg"
        : "/images/cat_cosmetics.jpg",
      row.category === "clothing"
        ? "/images/editorial_atelier.jpg"
        : "/images/prod_ritual_box.jpg",
    ],
    bestseller: stock > 0 && stock <= 15,
    stock,
    inStock: stock > 0,
    variants,
    sizes:
      row.category === "clothing"
        ? optionNames.length > 0
          ? optionNames
          : ["XS", "S", "M", "L", "XL", "2XL", "3XL"]
        : undefined,
    shades:
      row.category === "cosmetics" && optionNames.length > 0
        ? optionNames.map((name) => ({ name, hex: getShadeHex(name) }))
        : undefined,
    specs: [
      {
        label: "Category",
        value: row.category === "clothing" ? "Gender-Neutral Apparel" : "Botanical Cosmetics",
      },
      {
        label: "Availability",
        value: stock > 0 ? `${stock} units in stock` : "Out of stock",
      },
      { label: "Origin", value: "Made in India" },
    ],
    averageRating,
    reviewCount: reviewRatings.length,
  };
}

export interface FetchProductsResult {
  products: Product[];
  counts: { all: number; clothing: number; cosmetics: number };
  source: "supabase" | "static";
  error: string | null;
}

function isMissingProductsTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const code = "code" in error ? error.code : undefined;
  const message = "message" in error ? error.message : undefined;

  return (
    code === "PGRST205" ||
    (typeof message === "string" &&
      message.includes("public.products") &&
      message.includes("schema cache"))
  );
}

function getStaticProductDetail(idOrSlug: string): {
  product: Product | null;
  related: Product[];
  source: "static";
} {
  const product =
    PRODUCTS.find((item) => item.id === idOrSlug || item.slug === idOrSlug) ??
    null;

  return {
    product,
    related: product
      ? PRODUCTS.filter(
          (item) => item.category === product.category && item.id !== product.id
        ).slice(0, 4)
      : [],
    source: "static",
  };
}

function getStaticCatalog({
  category,
  query,
  sort,
}: {
  category: CategoryFilter;
  query: string;
  sort: SortMode;
}): FetchProductsResult {
  const normalizedQuery = query.trim().toLowerCase();
  let products = PRODUCTS.filter(
    (product) =>
      (category === "all" || product.category === category) &&
      (!normalizedQuery ||
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.shortDesc.toLowerCase().includes(normalizedQuery) ||
        product.category.includes(normalizedQuery))
  );

  if (sort === "price-asc") {
    products = [...products].sort((a, b) => a.price - b.price);
  } else if (sort === "price-desc") {
    products = [...products].sort((a, b) => b.price - a.price);
  }

  return {
    products,
    counts: {
      all: PRODUCTS.length,
      clothing: PRODUCTS.filter((product) => product.category === "clothing").length,
      cosmetics: PRODUCTS.filter((product) => product.category === "cosmetics").length,
    },
    source: "static",
    error: null,
  };
}

export async function fetchProductsFromCatalog({
  category = "all",
  query = "",
  sort = "featured",
}: {
  category?: CategoryFilter;
  query?: string;
  sort?: SortMode;
} = {}): Promise<FetchProductsResult> {
  if (!isSupabaseServerConfigured()) {
    return getStaticCatalog({ category, query, sort });
  }

  try {
    const supabase = await createClient();

    let dbQuery = supabase
      .from("products")
      .select("*, reviews(rating)");
    if (category === "clothing" || category === "cosmetics") {
      dbQuery = dbQuery.eq("category", category);
    }

    const sanitizedQ = query.trim().replace(/[,%()]/g, "");
    if (sanitizedQ) {
      dbQuery = dbQuery.or(
        `name.ilike.%${sanitizedQ}%,description.ilike.%${sanitizedQ}%,category.ilike.%${sanitizedQ}%`
      );
    }

    if (sort === "price-asc") {
      dbQuery = dbQuery.order("price", { ascending: true });
    } else if (sort === "price-desc") {
      dbQuery = dbQuery.order("price", { ascending: false });
    } else {
      dbQuery = dbQuery.order("created_at", { ascending: false });
    }

    const [
      { data, error },
      { data: variantData, error: variantError },
      { count: allCount },
      { count: clothingCount },
      { count: cosmeticsCount },
    ] =
      await Promise.all([
        dbQuery,
        supabase.from("product_variants").select("*"),
        supabase.from("products").select("*", { count: "exact", head: true }),
        supabase
          .from("products")
          .select("*", { count: "exact", head: true })
          .eq("category", "clothing"),
        supabase
          .from("products")
          .select("*", { count: "exact", head: true })
          .eq("category", "cosmetics"),
      ]);

    if (error || variantError) {
      if (
        isMissingProductsTableError(error) ||
        isMissingProductsTableError(variantError)
      ) {
        return getStaticCatalog({ category, query, sort });
      }

      return {
        ...getStaticCatalog({ category, query, sort }),
        error: error?.message ?? variantError?.message ?? "Failed to load products",
      };
    }

    const productRows =
      (data as Array<Omit<ProductRow, "product_variants">> | null) ?? [];
    const variantRows =
      (variantData as ProductVariantRow[] | null) ?? [];
    const mapped = productRows.map((row) =>
      mapSupabaseRowToProduct({
        ...row,
        product_variants: variantRows.filter(
          (variant) => variant.product_id === row.id
        ),
      })
    );
    return {
      products: mapped,
      counts: {
        all: allCount ?? mapped.length,
        clothing: clothingCount ?? 0,
        cosmetics: cosmeticsCount ?? 0,
      },
      source: "supabase",
      error: null,
    };
  } catch (err) {
    return {
      ...getStaticCatalog({ category, query, sort }),
      error: err instanceof Error ? err.message : "Failed to load products",
    };
  }
}

export async function fetchProductDetail(idOrSlug: string): Promise<{
  product: Product | null;
  related: Product[];
  source: "supabase" | "static";
}> {
  if (!isSupabaseServerConfigured()) {
    return getStaticProductDetail(idOrSlug);
  }

  try {
    const supabase = await createClient();
    let matchedRow: ProductRow | null = null;

    if (UUID_REGEX.test(idOrSlug)) {
      const { data, error } = await supabase
        .from("products")
        .select("*, reviews(rating), product_variants(*)")
        .eq("id", idOrSlug)
        .maybeSingle<ProductRow>();
      if (isMissingProductsTableError(error)) {
        return getStaticProductDetail(idOrSlug);
      }
      matchedRow = data ?? null;
    } else {
      const { data, error } = await supabase
        .from("products")
        .select("*, reviews(rating), product_variants(*)")
        .order("created_at", { ascending: false });
      if (isMissingProductsTableError(error)) {
        return getStaticProductDetail(idOrSlug);
      }
      const rows = (data as ProductRow[] | null) ?? [];
      matchedRow = rows.find((r) => slugify(r.name) === idOrSlug) ?? null;
    }

    if (!matchedRow) {
      return { product: null, related: [], source: "supabase" };
    }

    const { data: relatedRows } = await supabase
      .from("products")
    .select("*, reviews(rating), product_variants(*)")
      .neq("id", matchedRow.id)
    .eq("category", matchedRow.category)
      .order("created_at", { ascending: false })
      .limit(4);

    return {
      product: mapSupabaseRowToProduct(matchedRow),
      related: ((relatedRows as ProductRow[] | null) ?? []).map(
        mapSupabaseRowToProduct
      ),
      source: "supabase",
    };
  } catch {
    return getStaticProductDetail(idOrSlug);
  }
}

export async function fetchProductReviews(productId: string): Promise<{
    reviews: ReviewRow[];
    averageRating: number;
    reviewCount: number;
  }> {
    if (!isSupabaseServerConfigured()) {
      return { reviews: [], averageRating: 0, reviewCount: 0 };
    }

    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from("reviews")
        .select("id,product_id,user_id,rating,comment,created_at")
        .eq("product_id", productId)
        .order("created_at", { ascending: false });
      const reviews = (data as ReviewRow[] | null) ?? [];
      const averageRating =
        reviews.length > 0
          ? reviews.reduce((sum, review) => sum + review.rating, 0) /
            reviews.length
          : 0;
      return {
        reviews,
        averageRating,
        reviewCount: reviews.length,
      };
    } catch {
      return { reviews: [], averageRating: 0, reviewCount: 0 };
    }
}

export async function canCurrentUserReview(
    productId: string,
    userId: string
  ): Promise<boolean> {
    if (!isSupabaseServerConfigured()) return false;

    try {
      const supabase = createServiceClient();
      const { data: deliveredOrders } = await supabase
        .from("orders")
        .select("id")
        .eq("user_id", userId)
        .eq("status", "Delivered");
      const orderIds = (deliveredOrders ?? []).map((order) => order.id);
      if (orderIds.length === 0) return false;

      const { data: item } = await supabase
        .from("order_items")
        .select("id")
        .eq("product_id", productId)
        .in("order_id", orderIds)
        .limit(1)
        .maybeSingle();
      return Boolean(item);
    } catch {
      return false;
  }
}
