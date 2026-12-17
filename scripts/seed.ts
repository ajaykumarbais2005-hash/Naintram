import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { PRODUCTS as CATALOG_PRODUCTS } from "../src/data/catalog";

type ProductCategory = "clothing" | "cosmetics";
type OrderStatus = "Placed" | "Packed" | "Shipped" | "Delivered";

interface ProductSeed {
  name: string;
  category: ProductCategory;
  description: string;
  price: number;
  sizes_or_shades: string[];
  stock: number;
  image_url: string;
}

interface CustomerSeed {
  email: string;
  password: string;
  name: string;
  phone: string;
}

interface SeedItem {
  product: string;
  quantity: number;
  variant: string;
}

interface SeedOrder {
  customer: number;
  daysAgo: number;
  status: OrderStatus;
  items: SeedItem[];
}

const UNISEX_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];
const FOUNDATION_SHADES = [
  "01 Ivory Silk",
  "02 Petal Dew",
  "03 Warm Honey",
  "04 Sand Olive",
  "05 Golden Tan",
  "06 Toasted Almond",
  "07 Rich Amber",
  "08 Deep Espresso",
];

const LEGACY_PRODUCTS: ProductSeed[] = [
  {
    name: "Naintram Core Tee",
    category: "clothing",
    description: "100% cotton, 220 GSM, boxy unisex fit.",
    price: 799,
    sizes_or_shades: UNISEX_SIZES,
    stock: 24,
    image_url: "/images/prod_core_tee.jpg",
  },
  {
    name: "Indigo Oversized Hoodie",
    category: "clothing",
    description: "Brushed fleece hoodie with a relaxed drop shoulder.",
    price: 1899,
    sizes_or_shades: UNISEX_SIZES,
    stock: 12,
    image_url: "/images/prod_hoodie_indigo.jpg",
  },
  {
    name: "Sand Relaxed Trousers",
    category: "clothing",
    description: "Breathable cotton-linen wide-leg trousers.",
    price: 1499,
    sizes_or_shades: UNISEX_SIZES,
    stock: 16,
    image_url: "/images/prod_trousers_sand.jpg",
  },
  {
    name: "Terracotta Co-ord Set",
    category: "clothing",
    description: "Two-piece relaxed shirt and trouser co-ord set.",
    price: 2299,
    sizes_or_shades: UNISEX_SIZES,
    stock: 9,
    image_url: "/images/prod_terracotta_coord.jpg",
  },
  {
    name: "Utility Overshirt",
    category: "clothing",
    description: "Washed cotton twill overshirt with deep pockets.",
    price: 1799,
    sizes_or_shades: UNISEX_SIZES,
    stock: 14,
    image_url: "/images/prod_overshirt_utility.jpg",
  },
  {
    name: "Daily Canvas Tote",
    category: "clothing",
    description: "Heavyweight organic canvas everyday tote.",
    price: 499,
    sizes_or_shades: ["One Size"],
    stock: 30,
    image_url: "/images/prod_tote_canvas.jpg",
  },
  {
    name: "Nain Tinted Lip Balm SPF 15",
    category: "cosmetics",
    description: "Cushiony botanical lip balm with mineral SPF 15.",
    price: 349,
    sizes_or_shades: ["Clay", "Rose", "Nude"],
    stock: 18,
    image_url: "/images/prod_tint_apricot.jpg",
  },
  {
    name: "Skin Tint Serum Foundation",
    category: "cosmetics",
    description: "Flexible serum foundation for Indian undertones.",
    price: 799,
    sizes_or_shades: FOUNDATION_SHADES,
    stock: 15,
    image_url: "/images/prod_foundation_tint.jpg",
  },
  {
    name: "Kajal Intense",
    category: "cosmetics",
    description: "12-hour smudge-proof kajal in jet black.",
    price: 299,
    sizes_or_shades: ["Jet Black"],
    stock: 30,
    image_url: "/images/prod_kajal_eclipse.jpg",
  },
  {
    name: "Vitamin C Face Serum 30 ml",
    category: "cosmetics",
    description: "Brightening daily antioxidant glow serum.",
    price: 649,
    sizes_or_shades: ["Standard"],
    stock: 14,
    image_url: "/images/prod_serum_saffron.jpg",
  },
  {
    name: "Matte Sunscreen SPF 50",
    category: "cosmetics",
    description: "Zero white cast, weightless broad-spectrum gel.",
    price: 499,
    sizes_or_shades: ["Standard"],
    stock: 22,
    image_url: "/images/prod_sunscreen_matte.jpg",
  },
  {
    name: "Ritual Gift Box",
    category: "cosmetics",
    description: "Curated glow trio in a keepsake plum box.",
    price: 1199,
    sizes_or_shades: ["Standard"],
    stock: 10,
    image_url: "/images/prod_ritual_box.jpg",
  },
];

const LEGACY_PRODUCTS_BY_NAME = new Map(
  LEGACY_PRODUCTS.map((product) => [product.name, product])
);

const PRODUCTS: ProductSeed[] = CATALOG_PRODUCTS.map((product) => {
  const legacyProduct = LEGACY_PRODUCTS_BY_NAME.get(product.name);
  if (legacyProduct) {
    return legacyProduct;
  }

  return {
    name: product.name,
    category: product.category,
    description: product.shortDesc,
    price: product.price,
    sizes_or_shades:
      product.sizes ??
      product.shades?.map((shade) => shade.name) ??
      ["Standard"],
    stock: product.stock,
    image_url: product.image,
  };
});

const CUSTOMERS: CustomerSeed[] = [
  {
    email: "customer1@naintram.example.com",
    password: "Naintram123!",
    name: "Aarav Mehta",
    phone: "+91 98204 51290",
  },
  {
    email: "customer2@naintram.example.com",
    password: "Naintram123!",
    name: "Ira Kapoor",
    phone: "+91 98765 43210",
  },
  {
    email: "customer3@naintram.example.com",
    password: "Naintram123!",
    name: "Kabir Rao",
    phone: "+91 99876 54321",
  },
  {
    email: "customer4@naintram.example.com",
    password: "Naintram123!",
    name: "Mira Shah",
    phone: "+91 97654 32109",
  },
  {
    email: "customer5@naintram.example.com",
    password: "Naintram123!",
    name: "Zoya Khan",
    phone: "+91 96543 21098",
  },
];

const ORDERS: SeedOrder[] = [
  {
    customer: 0,
    daysAgo: 1,
    status: "Placed",
    items: [
      { product: "Naintram Core Tee", quantity: 1, variant: "M" },
      { product: "Nain Tinted Lip Balm SPF 15", quantity: 1, variant: "Clay" },
    ],
  },
  {
    customer: 1,
    daysAgo: 2,
    status: "Packed",
    items: [
      { product: "Indigo Oversized Hoodie", quantity: 1, variant: "L" },
      { product: "Matte Sunscreen SPF 50", quantity: 1, variant: "Standard" },
    ],
  },
  {
    customer: 2,
    daysAgo: 4,
    status: "Shipped",
    items: [
      { product: "Sand Relaxed Trousers", quantity: 1, variant: "S" },
      { product: "Vitamin C Face Serum 30 ml", quantity: 1, variant: "Standard" },
    ],
  },
  {
    customer: 3,
    daysAgo: 5,
    status: "Delivered",
    items: [
      { product: "Terracotta Co-ord Set", quantity: 1, variant: "M" },
      { product: "Kajal Intense", quantity: 1, variant: "Jet Black" },
    ],
  },
  {
    customer: 4,
    daysAgo: 7,
    status: "Delivered",
    items: [
      { product: "Utility Overshirt", quantity: 1, variant: "XL" },
      {
        product: "Skin Tint Serum Foundation",
        quantity: 1,
        variant: "03 Warm Honey",
      },
    ],
  },
  {
    customer: 0,
    daysAgo: 8,
    status: "Shipped",
    items: [
      { product: "Daily Canvas Tote", quantity: 2, variant: "One Size" },
    ],
  },
  {
    customer: 1,
    daysAgo: 10,
    status: "Delivered",
    items: [
      { product: "Naintram Core Tee", quantity: 1, variant: "L" },
      { product: "Indigo Oversized Hoodie", quantity: 1, variant: "M" },
    ],
  },
  {
    customer: 2,
    daysAgo: 11,
    status: "Packed",
    items: [
      { product: "Nain Tinted Lip Balm SPF 15", quantity: 2, variant: "Rose" },
    ],
  },
  {
    customer: 3,
    daysAgo: 14,
    status: "Delivered",
    items: [
      { product: "Ritual Gift Box", quantity: 1, variant: "Standard" },
      { product: "Kajal Intense", quantity: 1, variant: "Jet Black" },
    ],
  },
  {
    customer: 4,
    daysAgo: 16,
    status: "Shipped",
    items: [
      {
        product: "Skin Tint Serum Foundation",
        quantity: 1,
        variant: "05 Golden Tan",
      },
      { product: "Matte Sunscreen SPF 50", quantity: 1, variant: "Standard" },
    ],
  },
  {
    customer: 0,
    daysAgo: 18,
    status: "Delivered",
    items: [
      { product: "Sand Relaxed Trousers", quantity: 1, variant: "XL" },
      { product: "Naintram Core Tee", quantity: 1, variant: "S" },
    ],
  },
  {
    customer: 1,
    daysAgo: 21,
    status: "Delivered",
    items: [
      { product: "Vitamin C Face Serum 30 ml", quantity: 2, variant: "Standard" },
    ],
  },
  {
    customer: 2,
    daysAgo: 24,
    status: "Delivered",
    items: [
      { product: "Terracotta Co-ord Set", quantity: 1, variant: "L" },
      { product: "Nain Tinted Lip Balm SPF 15", quantity: 1, variant: "Nude" },
    ],
  },
  {
    customer: 3,
    daysAgo: 27,
    status: "Delivered",
    items: [
      { product: "Utility Overshirt", quantity: 1, variant: "M" },
      {
        product: "Skin Tint Serum Foundation",
        quantity: 1,
        variant: "02 Petal Dew",
      },
    ],
  },
  {
    customer: 4,
    daysAgo: 29,
    status: "Delivered",
    items: [
      { product: "Indigo Oversized Hoodie", quantity: 1, variant: "XL" },
      { product: "Ritual Gift Box", quantity: 1, variant: "Standard" },
    ],
  },
];

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing ${name}. Add it to .env.local.`);
  }
  return value;
}

function createServiceClient(): SupabaseClient {
  return createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );
}

async function ensureCustomers(supabase: SupabaseClient): Promise<string[]> {
  const { data: listData, error: listError } =
    await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listError) throw listError;

  const existingByEmail = new Map(
    listData.users.map((user) => [user.email?.toLowerCase(), user.id])
  );
  const ids: string[] = [];

  for (const customer of CUSTOMERS) {
    let userId = existingByEmail.get(customer.email.toLowerCase());
    if (!userId) {
      const { data, error } = await supabase.auth.admin.createUser({
        email: customer.email,
        password: customer.password,
        email_confirm: true,
        user_metadata: {
          name: customer.name,
          phone: customer.phone,
        },
      });
      if (error || !data.user) {
        throw error ?? new Error(`Unable to create ${customer.email}`);
      }
      userId = data.user.id;
    }

    const { error: profileError } = await supabase.from("profiles").upsert(
      {
        id: userId,
        name: customer.name,
        phone: customer.phone,
        role: "customer",
      },
      { onConflict: "id" }
    );
    if (profileError) throw profileError;
    ids.push(userId);
  }

  return ids;
}

async function seedProducts(supabase: SupabaseClient): Promise<Map<string, string>> {
  const { data: existingRows, error: existingError } = await supabase
    .from("products")
    .select("id,name");
  if (existingError) throw existingError;

  const existing = new Map(
    ((existingRows ?? []) as { id: string; name: string }[]).map((row) => [
      row.name,
      row.id,
    ])
  );

  for (const product of PRODUCTS) {
    const id = existing.get(product.name);
    if (id) {
      const { error } = await supabase
        .from("products")
        .update(product)
        .eq("id", id);
      if (error) throw error;
    } else {
      const { data, error } = await supabase
        .from("products")
        .insert(product)
        .select("id")
        .single();
      if (error || !data) {
        throw error ?? new Error(`Unable to insert ${product.name}`);
      }
      existing.set(product.name, data.id);
    }
  }

  return existing;
}

async function seedOrders(
  supabase: SupabaseClient,
  customerIds: string[],
  productIds: Map<string, string>
) {
  const { error: deleteError } = await supabase
    .from("orders")
    .delete()
    .like("razorpay_payment_id", "seed_%");
  if (deleteError) throw deleteError;

  for (const product of PRODUCTS) {
    const productId = productIds.get(product.name);
    if (!productId) {
      throw new Error(`Missing product ID for ${product.name}`);
    }
    const { error } = await supabase
      .from("products")
      .update({ stock: product.stock })
      .eq("id", productId);
    if (error) throw error;
  }

  for (let index = 0; index < ORDERS.length; index += 1) {
    const seedOrder = ORDERS[index];
    const customer = CUSTOMERS[seedOrder.customer];
    const customerId = customerIds[seedOrder.customer];
    const items = seedOrder.items.map((item) => {
      const productId = productIds.get(item.product);
      if (!productId) {
        throw new Error(`Missing product ID for ${item.product}`);
      }
      return {
        product_id: productId,
        quantity: item.quantity,
        size_or_shade: item.variant,
      };
    });

    const address = {
      fullName: customer.name,
      phone: customer.phone,
      line: `${100 + index} Naintram Road`,
      city: "Mumbai",
      state: "Maharashtra",
      pin: "400050",
    };
    const razorpayOrderId = `seed_order_${index + 1}`;
    const razorpayPaymentId = `seed_payment_${index + 1}`;
    const subtotal = seedOrder.items.reduce((total, item) => {
      const product = PRODUCTS.find((candidate) => candidate.name === item.product);
      if (!product) {
        throw new Error(`Missing product price for ${item.product}`);
      }
      return total + product.price * item.quantity;
    }, 0);
    const expectedAmount = subtotal + (subtotal >= 999 ? 0 : 79);

    const { data: orderId, error: rpcError } = await supabase.rpc(
      "create_paid_order",
      {
        p_user_id: customerId,
        p_razorpay_order_id: razorpayOrderId,
        p_razorpay_payment_id: razorpayPaymentId,
        p_address: address,
        p_items: items,
        p_expected_amount: expectedAmount,
      }
    );
    if (rpcError || typeof orderId !== "string") {
      throw rpcError ?? new Error(`Unable to create seed order ${index + 1}`);
    }

    const createdAt = new Date();
    createdAt.setUTCHours(12, 0, 0, 0);
    createdAt.setUTCDate(createdAt.getUTCDate() - seedOrder.daysAgo);

    const { error: updateError } = await supabase
      .from("orders")
      .update({
        created_at: createdAt.toISOString(),
        status: seedOrder.status,
      })
      .eq("id", orderId);
    if (updateError) throw updateError;
  }
}

async function main() {
  const supabase = createServiceClient();
  const customerIds = await ensureCustomers(supabase);
  const productIds = await seedProducts(supabase);
  await seedOrders(supabase, customerIds, productIds);

  console.log(
    `Seed complete: ${PRODUCTS.length} products, ${CUSTOMERS.length} customers, ${ORDERS.length} orders.`
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
