export type ProductCategory = "clothing" | "cosmetics";

export interface ShadeOption {
  name: string;
  hex: string;
}

export interface ProductVariant {
  sizeOrShade: string;
  stock: number;
  sku: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  price: number;
  shortDesc: string;
  fullDesc: string;
  category: ProductCategory;
  image: string;
  gallery: string[];
  bestseller?: boolean;
  stock: number;
  inStock: boolean;
  variants?: ProductVariant[];
  sizes?: string[];
  shades?: ShadeOption[];
  specs: ProductSpec[];
  averageRating?: number;
  reviewCount?: number;
}

export interface OrderRecord {
  id: string;
  date: string;
  status: "Placed" | "Packed" | "Shipped" | "Delivered";
  total: number;
  summary: string;
  images: { src: string; alt: string }[];
}

const CLOTHING_IMAGES = [
  "/images/prod_core_tee.jpg",
  "/images/prod_hoodie_indigo.jpg",
  "/images/prod_trousers_sand.jpg",
  "/images/prod_terracotta_coord.jpg",
  "/images/prod_overshirt_utility.jpg",
  "/images/prod_tote_canvas.jpg",
  "/images/prod_kurta_plum.jpg",
  "/images/prod_coord_moonmilk.jpg",
  "/images/prod_jacket_chanderi.jpg",
  "/images/cat_apparel.jpg",
];

const COSMETICS_IMAGES = [
  "/images/prod_tint_apricot.jpg",
  "/images/prod_foundation_tint.jpg",
  "/images/prod_kajal_eclipse.jpg",
  "/images/prod_serum_saffron.jpg",
  "/images/prod_sunscreen_matte.jpg",
  "/images/prod_ritual_box.jpg",
  "/images/cat_cosmetics.jpg",
];

const UNISEX_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

function buildStaticVariants(
  names: string[],
  totalStock: number,
  productId: string
): ProductVariant[] {
  const base = Math.floor(totalStock / names.length);
  const remainder = totalStock % names.length;
  return names.map((name, index) => ({
    sizeOrShade: name,
    stock: base + (index < remainder ? 1 : 0),
    sku: `STATIC-${productId}-${index + 1}`,
  }));
}

const LIP_SHADES: ShadeOption[] = [
  { name: "Clay", hex: "#B4654A" },
  { name: "Rose", hex: "#C96A7A" },
  { name: "Nude", hex: "#D7A88E" },
];

const FOUNDATION_SHADES: ShadeOption[] = [
  { name: "01 Ivory Silk", hex: "#F2D6C3" },
  { name: "02 Petal Dew", hex: "#EAC2AF" },
  { name: "03 Warm Honey", hex: "#DDA984" },
  { name: "04 Sand Olive", hex: "#CCA07A" },
  { name: "05 Golden Tan", hex: "#B67D56" },
  { name: "06 Toasted Almond", hex: "#9E6A47" },
  { name: "07 Rich Amber", hex: "#855235" },
  { name: "08 Deep Espresso", hex: "#6B3F26" },
];

const SHADE_HEX_MAP: Record<string, string> = {
  clay: "#B4654A",
  rose: "#C96A7A",
  nude: "#D7A88E",
  "01 ivory silk": "#F2D6C3",
  "02 petal dew": "#EAC2AF",
  "03 warm honey": "#DDA984",
  "04 sand olive": "#CCA07A",
  "05 golden tan": "#B67D56",
  "06 toasted almond": "#9E6A47",
  "07 rich amber": "#855235",
  "08 deep espresso": "#6B3F26",
  "jet black": "#1B161C",
  plum: "#4F1D52",
  apricot: "#F09B6E",
  saffron: "#D9822B",
  terracotta: "#B85D43",
};

export function getShadeHex(name: string): string {
  const key = name.trim().toLowerCase();
  return SHADE_HEX_MAP[key] ?? "#D7A88E";
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

type RawItem = readonly [name: string, price: number, desc: string, bestseller: boolean, stock?: number];

const CLOTHING_SEED: readonly RawItem[] = [
  ["Naintram Core Tee", 799, "100% cotton, 220 GSM, boxy unisex fit. XS–3XL.", true, 24],
  ["Indigo Oversized Hoodie", 1899, "Brushed fleece, relaxed drop shoulder. XS–3XL.", true, 12],
  ["Sand Relaxed Trousers", 1499, "Breathable cotton-linen wide leg. XS–3XL.", false, 16],
  ["Terracotta Co-ord Set", 2299, "Two-piece relaxed shirt & trouser set. XS–3XL.", false, 9],
  ["Utility Overshirt", 1799, "Washed cotton twill with deep pockets. XS–3XL.", false, 14],
  ["Daily Canvas Tote", 499, "Heavyweight organic canvas, one size.", false, 0],
  ["Zari Draped Kurta", 2499, "Handwoven plum silk-cotton kurta. XS–3XL.", true, 7],
  ["Moonmilk Linen Co-ord", 2699, "Airy ivory handloom co-ord set. XS–3XL.", false, 10],
  ["Chanderi Silk Bomber", 3499, "Lightweight zari-woven unisex jacket. XS–3XL.", false, 5],
  ["Khadi Boxy Shirt", 1399, "Handspun breathable khadi cotton. XS–3XL.", false, 18],
  ["Ajrakh Camp Shirt", 1599, "Natural indigo block-printed shirt. XS–3XL.", false, 15],
  ["Jamdani Relaxed Kurta", 2199, "Sheer Bengal cotton weave kurta. XS–3XL.", false, 11],
  ["Mulmul Pleated Trouser", 1649, "Double-gauze cotton wide trouser. XS–3XL.", false, 14],
  ["Charcoal Heavy Tee", 849, "240 GSM combed cotton jersey. XS–3XL.", false, 20],
  ["Plum Fleece Crewneck", 1699, "Soft brushed organic cotton sweat. XS–3XL.", false, 12],
  ["Sage Cotton Tunic", 1299, "Longline unisex linen-cotton tunic. XS–3XL.", false, 16],
  ["Indigo Block Overshirt", 1999, "Quilted indigo twill work jacket. XS–3XL.", false, 8],
  ["Terracotta Wrap Skirt", 1549, "Adjustable unisex drape wrap. XS–3XL.", false, 13],
  ["Raw Silk Nehru Vest", 2399, "Tailored festive sleeveless vest. XS–3XL.", false, 6],
  ["Handloom Wide Pant", 1599, "Elasticated waist handwoven pant. XS–3XL.", false, 14],
  ["Monsoon Trench Coat", 3899, "Water-repellent cotton gabardine. XS–3XL.", false, 5],
  ["Organic Poplin Tunic", 1199, "Crisp everyday studio shirt. XS–3XL.", false, 19],
  ["Slate Utility Cargo", 1899, "Relaxed multi-pocket twill pant. XS–3XL.", false, 11],
  ["Saffron Slub Henley", 999, "Textured organic slub cotton. XS–3XL.", false, 17],
  ["Espresso Rib Cardigan", 2099, "Fine-gauge merino-cotton knit. XS–3XL.", false, 9],
  ["Ivory Handwoven Scarf", 799, "Loom-finished tussar cotton stole. One size.", false, 22],
  ["Ochre Drawstring Short", 949, "Knee-length linen lounge shorts. XS–3XL.", false, 15],
  ["Dusk Bandhgala Jacket", 3699, "Minimalist structured evening coat. XS–3XL.", false, 4],
  ["Kora Muslin Kurta", 1799, "Unbleached handloom muslin kurta. XS–3XL.", false, 12],
  ["Pebble Knit Polo", 1199, "Breathable waffle-knit collar. XS–3XL.", false, 16],
  ["Mahogany Corduroy Pant", 1949, "8-wale soft cotton corduroy. XS–3XL.", false, 10],
  ["Alabaster Boxy Hoodie", 1849, "Garment-dyed fleece pullover. XS–3XL.", false, 11],
  ["Banyan Relaxed Tee", 749, "Everyday 200 GSM organic tee. XS–3XL.", false, 28],
  ["Cinnamon Linen Shirt", 1499, "Pre-washed European flax-cotton. XS–3XL.", false, 14],
  ["Midnight Dhoti Trouser", 1699, "Draped contemporary pleated pant. XS–3XL.", false, 9],
  ["Clay Utility Vest", 1449, "Layering gilet with patch pockets. XS–3XL.", false, 13],
  ["Lotus Embroidered Tee", 999, "Tonal chain-stitch chest motif. XS–3XL.", false, 21],
  ["Moss Twill Jacket", 2499, "Structured chore coat in moss. XS–3XL.", false, 7],
  ["Silt Knit Sweater", 1999, "Relaxed drop-shoulder crew knit. XS–3XL.", false, 10],
  ["Varanasi Silk Stole", 1299, "Handwoven zari border wrap. One size.", false, 14],
  ["Cinder Lounge Jogger", 1399, "Tapered organic French terry. XS–3XL.", false, 18],
  ["Apricot Garment Tee", 799, "Enzyme-washed soft jersey tee. XS–3XL.", false, 25],
  ["Teal Accent Cap", 599, "6-panel organic cotton twill cap. One size.", false, 30],
  ["Bespoke Denim Overshirt", 2199, "10 oz selvedge indigo twill. XS–3XL.", false, 8],
  ["Sandstone Chino", 1599, "Tailored relaxed straight chino. XS–3XL.", false, 15],
  ["Plum Velvet Kurta", 2999, "Evening-ready micro-velvet drape. XS–3XL.", false, 6],
  ["Gossamer Summer Shirt", 1299, "Featherlight khadi gauze shirt. XS–3XL.", false, 17],
  ["Studio Canvas Weekender", 1899, "Oversized carryall with inner zip. One size.", false, 11],
  ["Naintram Travel Pouch", 649, "Quilted plum cotton zip organizer. One size.", false, 22],
  ["Heritage Wool-Cotton Shawl", 2299, "Warm reversible winter wrap. One size.", false, 9],
];

const COSMETICS_SEED: readonly RawItem[] = [
  ["Nain Tinted Lip Balm SPF 15", 349, "Shades: Clay, Rose, Nude.", true, 18],
  ["Skin Tint Serum Foundation", 799, "8 flexible shades for Indian undertones.", true, 15],
  ["Kajal Intense", 299, "12-hour smudge-proof wear, jet black.", false, 30],
  ["Vitamin C Face Serum 30 ml", 649, "Brightening daily antioxidant glow drops.", false, 14],
  ["Matte Sunscreen SPF 50", 499, "Zero white cast, weightless broad-spectrum gel.", false, 22],
  ["Ritual Gift Box", 1199, "Curated glow trio in our keepsake plum box.", false, 0],
  ["Kumkumadi Saffron Oil", 899, "Cold-pressed Kashmiri saffron elixir, 30 ml.", true, 10],
  ["Niacinamide 10% Drops", 599, "Pore-refining barrier serum, 30 ml.", false, 19],
  ["Kokum Overnight Lip Mask", 399, "Deeply restorative botanical butter balm.", false, 24],
  ["Kannauj Rosewater Mist", 349, "Steam-distilled damask rose toner, 100 ml.", false, 28],
  ["Charcoal & Neem Clay Mask", 449, "Clarifying weekly detox paste, 75 g.", false, 16],
  ["Apricot Cheek & Lip Tint", 499, "Dewy buildable cream blush.", false, 20],
  ["Plum Berry Satin Lip Crème", 549, "Velvet-matte botanical pigment.", false, 14],
  ["Sheer Mineral Compact", 649, "Talc-free blurring setting powder.", false, 12],
  ["Bakuchiol Night Serum", 749, "Gentle plant retinol renewal oil, 30 ml.", false, 11],
  ["Sandalwood Soothing Gel", 399, "Cooling aloe & Mysore chandan gel.", false, 25],
  ["Turmeric & Oat Cleanser", 379, "Non-stripping cream face wash, 100 ml.", false, 21],
  ["Ceramide Barrier Cream", 699, "Rich daily hydration moisturizer, 50 g.", false, 15],
  ["Lunar Dew Highlighter", 549, "Champagne-pearl liquid glow drops.", false, 17],
  ["Almond Under-Eye Elixir", 499, "Caffeine & sweet almond roller, 15 ml.", false, 16],
  ["Vetiver & Mint Face Mist", 329, "Refreshing khus hydrating spritz.", false, 24],
  ["Cedarwood Body Oil 100 ml", 699, "Fast-absorbing dry botanical oil.", false, 13],
  ["Hibiscus AHA Peel 30 ml", 599, "Gentle weekly resurfacing drops.", false, 18],
  ["Eclipse Brow Sculpt Gel", 399, "Feather-light hold & natural tint.", false, 22],
  ["Moringa Cleansing Balm", 549, "Melts away waterproof SPF & kajal.", false, 15],
  ["Rosehip Glow Facial Oil", 649, "Omega-rich radiance booster, 30 ml.", false, 14],
  ["Licorice Dark Spot Serum", 699, "Even-tone brightening concentrate.", false, 12],
  ["Cardamom Lip Scrub", 299, "Fine cane sugar & ghee polish.", false, 26],
  ["Matte Setting Mist 60 ml", 449, "12-hour humidity-proof veil.", false, 19],
  ["Terracotta Cream Bronzer", 599, "Warm sun-kissed stick tint.", false, 14],
  ["Ashwagandha Calming Cream", 649, "Adaptogenic stress-relief balm.", false, 13],
  ["Jasmine Hand & Cuticle Crème", 349, "Silky mogra & shea butter.", false, 27],
  ["Saffron & Honey Body Polish", 549, "Creamy exfoliating shower scrub.", false, 15],
  ["Peptide Lash & Brow Serum", 499, "Nourishing castor & peptide gel.", false, 16],
  ["Nain SPF 30 Lip Oil", 399, "Glossy non-sticky sun shield.", false, 21],
  ["Clay Pore-Blurring Primer", 599, "Silicone-free velvet canvas.", false, 12],
  ["Amla Hair & Scalp Elixir", 549, "Strengthening cold-pressed oil.", false, 18],
  ["Rose Quartz Gua Sha Tool", 699, "Hand-carved facial contour stone.", false, 9],
  ["Bergamot Mineral Deo Balm", 379, "Aluminum-free baking-soda-free stick.", false, 20],
  ["Satin Finish Concealer", 499, "Crease-proof 6-shade concealer.", false, 15],
  ["Tulsi Clarifying Toner", 349, "Balancing alcohol-free mist.", false, 23],
  ["Moonmilk Oat Body Lotion", 499, "Fragrance-free sensitive hydrator.", false, 18],
  ["Kohl & Liner Duo", 449, "Jet black kajal + precision brush.", false, 17],
  ["Papaya Enzyme Polish", 429, "Brightening gentle exfoliator.", false, 16],
  ["Chamomile Sleep Balm", 399, "Soothing temple & pulse salve.", false, 20],
  ["SPF 50 Mineral Mist", 549, "On-the-go over-makeup sun mist.", false, 14],
  ["Velvet Rose Cheek Stick", 529, "Effortless finger-blend blush.", false, 15],
  ["Ginseng & C Eye Patches", 449, "30 pairs cooling hydrogel masks.", false, 19],
  ["Discovery Skincare Kit", 899, "Travel-size cleanser, serum & SPF.", false, 11],
  ["Signature Kajal & Lip Duo", 599, "Bestselling everyday eye & lip pair.", false, 14],
];

export const PRODUCTS: Product[] = [
  ...CLOTHING_SEED.map(([name, price, desc, bestseller, stock = 12], index): Product => {
    const image = CLOTHING_IMAGES[index % CLOTHING_IMAGES.length];
    const isOneSize = desc.toLowerCase().includes("one size");
    const sizes = isOneSize ? ["One Size"] : UNISEX_SIZES;
    const id = String(index + 1);
    return {
      id,
      slug: slugify(name),
      name,
      price,
      shortDesc: desc,
      fullDesc:
        index === 0
          ? "100% combed Indian cotton in a structured 220 GSM jersey with a relaxed, boxy unisex fit. Pre-shrunk for everyday wear and finished with a soft rib-knit crew neckline."
          : `${desc} Tailored in small batches across India with breathable natural fibres and a relaxed gender-neutral silhouette designed for effortless everyday layering.`,
      category: "clothing",
      image,
      gallery: [image, "/images/cat_apparel.jpg", "/images/editorial_atelier.jpg"],
      bestseller,
      stock,
      inStock: stock > 0,
      sizes,
      variants: buildStaticVariants(sizes, stock, id),
      specs: [
        { label: "Fabric", value: index === 0 ? "100% Cotton, 220 GSM" : "Indian Handloom & Organic Cotton" },
        { label: "Fit", value: isOneSize ? "Universal Carry Fit" : "Boxy Unisex Silhouette" },
        { label: "Origin", value: "Made in India" },
      ],
    };
  }),
  ...COSMETICS_SEED.map(([name, price, desc, bestseller, stock = 15], index): Product => {
    const image = COSMETICS_IMAGES[index % COSMETICS_IMAGES.length];
    const isLip = name.includes("Lip") || name.includes("Cheek");
    const isFoundation = name.includes("Foundation") || name.includes("Concealer");
    const shades = isFoundation
      ? FOUNDATION_SHADES
      : isLip
        ? LIP_SHADES
        : undefined;
    const variantNames = shades?.map((shade) => shade.name) ?? ["Standard"];
    const id = String(51 + index);
    return {
      id,
      slug: slugify(name),
      name,
      price,
      shortDesc: desc,
      fullDesc:
        index === 0
          ? "A cushiony, non-sticky botanical lip balm infused with raw kokum butter, sweet almond oil, and mineral SPF 15. Delivers a sheer, buildable wash of colour tailored for Indian skin tones."
          : `${desc} Formulated in India with clean botanical actives, cruelty-free pigments, and climate-smart wear tested for humid Indian days.`,
      category: "cosmetics",
      image,
      gallery: [image, "/images/cat_cosmetics.jpg", "/images/prod_ritual_box.jpg"],
      bestseller,
      stock,
      inStock: stock > 0,
      shades,
      variants: buildStaticVariants(variantNames, stock, id),
      specs: [
        { label: "Finish", value: isLip ? "Sheer, Buildable Tint" : "Breathable Skin-First Finish" },
        { label: "Key Actives", value: "Kokum Butter, Saffron & Vitamin E" },
        { label: "Origin", value: "Made in India · Vegan" },
      ],
    };
  }),
];

export const HOMEPAGE_BESTSELLERS: Product[] = [
  PRODUCTS.find((p) => p.slug === "naintram-core-tee")!,
  PRODUCTS.find((p) => p.slug === "indigo-oversized-hoodie")!,
  PRODUCTS.find((p) => p.slug === "nain-tinted-lip-balm-spf-15")!,
  PRODUCTS.find((p) => p.slug === "skin-tint-serum-foundation")!,
];

export const SAMPLE_ORDERS: OrderRecord[] = [
  {
    id: "#NT-2026-8419",
    date: "10 Dec 2026",
    status: "Placed",
    total: 3047,
    summary:
      "Naintram Core Tee (M), Indigo Oversized Hoodie (L), Nain Tinted Lip Balm SPF 15 (Clay)",
    images: [
      { src: "/images/prod_core_tee.jpg", alt: "Naintram Core Tee" },
      { src: "/images/prod_hoodie_indigo.jpg", alt: "Indigo Oversized Hoodie" },
      { src: "/images/prod_tint_apricot.jpg", alt: "Nain Tinted Lip Balm SPF 15" },
    ],
  },
  {
    id: "#NT-2026-8304",
    date: "06 Dec 2026",
    status: "Packed",
    total: 1199,
    summary: "Ritual Gift Box × 1",
    images: [{ src: "/images/prod_ritual_box.jpg", alt: "Ritual Gift Box" }],
  },
  {
    id: "#NT-2026-8192",
    date: "28 Nov 2026",
    status: "Shipped",
    total: 2299,
    summary: "Terracotta Co-ord Set (M) × 1",
    images: [{ src: "/images/prod_terracotta_coord.jpg", alt: "Terracotta Co-ord Set" }],
  },
  {
    id: "#NT-2026-7940",
    date: "14 Nov 2026",
    status: "Delivered",
    total: 948,
    summary: "Vitamin C Face Serum 30 ml, Kajal Intense",
    images: [
      { src: "/images/prod_serum_saffron.jpg", alt: "Vitamin C Face Serum 30 ml" },
      { src: "/images/prod_kajal_eclipse.jpg", alt: "Kajal Intense" },
    ],
  },
];

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function getDefaultVariant(product: Product): string {
  if (product.sizes?.length === 1) {
    return product.sizes[0];
  }

  if (product.shades?.length === 1) {
    return product.shades[0].name;
  }
  if ((product.sizes?.length ?? 0) > 1 || (product.shades?.length ?? 0) > 1) {
    return "";
  }
  return "Standard";
}

export function getVariantStock(
  product: Product,
  sizeOrShade: string
): number {
  if (!product.variants || product.variants.length === 0) {
    return product.stock;
  }
  return (
    product.variants.find(
      (variant) => variant.sizeOrShade === sizeOrShade
    )?.stock ?? 0
  );
}

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug || p.id === slug);
}

export function getProductById(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}
