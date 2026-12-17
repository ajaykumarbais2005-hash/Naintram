"use client";

import Image from "next/image";
import { useMemo, useState, type FormEvent } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Link from "next/link";
import { Button } from "@/components/Button";
import { formatINR } from "@/data/catalog";
import type {
  AdminOrderRow,
  CouponRow,
  OrderStatus,
  ProductCategory,
  ProductRow,
  ProfileRow,
} from "@/lib/supabase/types";

type DashTab =
  | "overview"
  | "orders"
  | "customers"
  | "inventory"
  | "products"
  | "coupons";

const ORDER_STATUSES: OrderStatus[] = [
  "Placed",
  "Packed",
  "Shipped",
  "Delivered",
];

interface ProductFormState {
  name: string;
  category: ProductCategory;
  price: string;
  stock: string;
  variants: string;
  description: string;
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  name: "",
  category: "clothing",
  price: "",
  stock: "0",
  variants: "",
  description: "",
};

function parseVariants(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

async function uploadProductImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.set("file", file);
  const response = await fetch("/api/admin/products/upload", {
    method: "POST",
    body: formData,
  });
  const data = (await response.json()) as {
    imageUrl?: string;
    error?: string;
  };
  if (!response.ok || !data.imageUrl) {
    throw new Error(data.error ?? "Unable to upload image.");
  }
  return data.imageUrl;
}

export function AdminDashboardClient({
  adminName,
  initialProducts,
  initialOrders,
  initialProfiles,
  initialCoupons,
  lowStockThreshold,
}: {
  adminName: string;
  initialProducts: ProductRow[];
  initialOrders: AdminOrderRow[];
  initialProfiles: ProfileRow[];
  initialCoupons: CouponRow[];
  lowStockThreshold: number;
}) {
  const [activeTab, setActiveTab] = useState<DashTab>("overview");
  const [products, setProducts] = useState<ProductRow[]>(initialProducts);
  const [orders, setOrders] = useState<AdminOrderRow[]>(initialOrders);
  const [profiles] = useState<ProfileRow[]>(initialProfiles);
  const [coupons, setCoupons] = useState<CouponRow[]>(initialCoupons);
  const [threshold, setThreshold] = useState(lowStockThreshold);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [dateRange, setDateRange] = useState<7 | 30 | 90>(7);
  const [rangeAnchor] = useState(() => Date.now());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [orderSearch, setOrderSearch] = useState("");
  const [newProduct, setNewProduct] =
    useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [newImage, setNewImage] = useState<File | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editProduct, setEditProduct] =
    useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [editImage, setEditImage] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>(
    Object.fromEntries(
      initialProducts.map((product) => [product.id, String(product.stock)])
    )
  );
  const [couponDraft, setCouponDraft] = useState({
    code: "",
    type: "percent" as "percent" | "flat",
    value: "",
    min_order: "",
    max_uses: "",
    expires_at: "",
    active: true,
  });

  const profileMap = useMemo(
    () => new Map(profiles.map((profile) => [profile.id, profile])),
    [profiles]
  );

  const filteredOrders = useMemo(() => {
    const query = orderSearch.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter((order) => {
      const profileName = profileMap.get(order.user_id)?.name ?? "";
      const addressName =
        typeof order.address.fullName === "string"
          ? order.address.fullName
          : "";
      return `${order.id} ${profileName} ${addressName}`
        .toLowerCase()
        .includes(query);
    });
  }, [orderSearch, orders, profileMap]);

  const rangeOrders = useMemo(() => {
    const start = rangeAnchor - dateRange * 24 * 60 * 60 * 1000;
    return orders.filter(
      (order) => new Date(order.created_at).getTime() >= start
    );
  }, [dateRange, orders, rangeAnchor]);

  const totalRevenue = rangeOrders.reduce(
    (sum, order) => sum + Number(order.total),
    0
  );
  const placedCount = rangeOrders.filter((order) => order.status === "Placed").length;
  const deliveredCount = rangeOrders.filter(
    (order) => order.status === "Delivered"
  ).length;
  const averageOrderValue =
    rangeOrders.length > 0 ? totalRevenue / rangeOrders.length : 0;
  const lowStockCount = products.filter(
    (product) => product.stock <= threshold
  ).length;

  const categorySales = useMemo(() => {
    const totals = { clothing: 0, cosmetics: 0 };
    for (const order of rangeOrders) {
      for (const item of order.order_items) {
        const category = item.products?.category;
        if (category === "clothing" || category === "cosmetics") {
          totals[category] += Number(item.price) * item.qty;
        }
      }
    }
    return totals;
  }, [rangeOrders]);

  const topProducts = useMemo(() => {
    const totals = new Map<string, { name: string; quantity: number }>();
    for (const order of orders) {
      for (const item of order.order_items) {
        const key = item.product_id;
        const current = totals.get(key) ?? {
          name: item.products?.name ?? "Product",
          quantity: 0,
        };
        current.quantity += item.qty;
        totals.set(key, current);
      }
    }
    return [...totals.values()]
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 3);
  }, [orders]);

  const salesChart = useMemo(() => {
    const days = Array.from({ length: dateRange }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (dateRange - 1 - index));
      return date;
    });
    const totals = new Map<string, number>();
    for (const order of rangeOrders) {
      const date = new Date(order.created_at);
      date.setHours(0, 0, 0, 0);
      const key = date.toISOString().slice(0, 10);
      totals.set(key, (totals.get(key) ?? 0) + Number(order.total));
    }
    return days.map((date) => ({
      day: date.toLocaleDateString("en-IN", { weekday: "short" }),
      sales: totals.get(date.toISOString().slice(0, 10)) ?? 0,
    }));
  }, [dateRange, rangeOrders]);

  const setSuccess = (message: string) => {
    setErrorMessage(null);
    setStatusMessage(message);
  };

  const setFailure = (message: string) => {
    setStatusMessage(null);
    setErrorMessage(message);
  };

  const handleOrderStatusChange = async (
    orderId: string,
    status: OrderStatus
  ) => {
    setErrorMessage(null);
    setStatusMessage(null);
    let courierName: string | undefined;
    let trackingUrl: string | undefined;
    if (status === "Shipped") {
      courierName = window.prompt("Courier name")?.trim() || undefined;
      trackingUrl = window.prompt("Tracking URL")?.trim() || undefined;
      if (!courierName || !trackingUrl) {
        setFailure("Courier name and tracking URL are required for Shipped.");
        return;
      }
    }

    const response = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, courier_name: courierName, tracking_url: trackingUrl }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setFailure(data.error ?? "Failed to update order status.");
      return;
    }
    setOrders((current) =>
      current.map((order) =>
        order.id === orderId ? { ...order, status } : order
      )
    );
    setSuccess(`Order updated to ${status}.`);
  };

  const handleCancelOrder = async (orderId: string) => {
    setErrorMessage(null);
    setStatusMessage(null);
    const response = await fetch(`/api/admin/orders/${orderId}/cancel`, {
      method: "POST",
    });
    const data = (await response.json()) as {
      order?: { status?: OrderStatus };
      error?: string;
    };
    if (!response.ok) {
      setFailure(data.error ?? "Failed to cancel order.");
      return;
    }
    setOrders((current) =>
      current.map((order) =>
        order.id === orderId
          ? { ...order, status: data.order?.status ?? "Cancelled" }
          : order
      )
    );
    setSuccess(
      data.order?.status === "Refunded"
        ? "Order cancelled and refunded."
        : "Order cancelled."
    );
  };

  const handleSaveThreshold = async () => {
    const response = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ low_stock_threshold: threshold }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setFailure(data.error ?? "Unable to save threshold.");
      return;
    }
    setSuccess("Low-stock threshold saved.");
  };

  const handleCouponSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const response = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...couponDraft,
        value: Number(couponDraft.value),
        min_order: Number(couponDraft.min_order || 0),
        max_uses: Number(couponDraft.max_uses),
        expires_at: couponDraft.expires_at || null,
      }),
    });
    const data = (await response.json()) as {
      coupon?: CouponRow;
      error?: string;
    };
    if (!response.ok || !data.coupon) {
      setFailure(data.error ?? "Unable to create coupon.");
      return;
    }
    setCoupons((current) => [data.coupon as CouponRow, ...current]);
    setCouponDraft({
      code: "",
      type: "percent",
      value: "",
      min_order: "",
      max_uses: "",
      expires_at: "",
      active: true,
    });
    setSuccess("Coupon created.");
  };

  const handleCouponToggle = async (coupon: CouponRow) => {
    const response = await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        min_order: coupon.min_order,
        max_uses: coupon.max_uses,
        expires_at: coupon.expires_at,
        active: !coupon.active,
      }),
    });
    const data = (await response.json()) as {
      coupon?: CouponRow;
      error?: string;
    };
    if (!response.ok || !data.coupon) {
      setFailure(data.error ?? "Unable to update coupon.");
      return;
    }
    setCoupons((current) =>
      current.map((item) =>
        item.code === coupon.code ? (data.coupon as CouponRow) : item
      )
    );
    setSuccess(`Coupon ${data.coupon.active ? "activated" : "deactivated"}.`);
  };

  const handleCouponEdit = async (coupon: CouponRow) => {
    const value = window.prompt("Coupon value", String(coupon.value));
    const maxUses = window.prompt("Maximum uses", String(coupon.max_uses));
    const minOrder = window.prompt("Minimum order", String(coupon.min_order));
    if (value === null || maxUses === null || minOrder === null) return;

    const response = await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: coupon.code,
        type: coupon.type,
        value: Number(value),
        min_order: Number(minOrder),
        max_uses: Number(maxUses),
        expires_at: coupon.expires_at,
        active: coupon.active,
      }),
    });
    const data = (await response.json()) as {
      coupon?: CouponRow;
      error?: string;
    };
    if (!response.ok || !data.coupon) {
      setFailure(data.error ?? "Unable to edit coupon.");
      return;
    }
    setCoupons((current) =>
      current.map((item) =>
        item.code === coupon.code ? (data.coupon as CouponRow) : item
      )
    );
    setSuccess("Coupon updated.");
  };

  const handleCreateProduct = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const imageUrl = newImage ? await uploadProductImage(newImage) : null;
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newProduct.name,
          category: newProduct.category,
          price: Number(newProduct.price),
          stock: Number(newProduct.stock),
          sizes_or_shades: parseVariants(newProduct.variants),
          description: newProduct.description,
          image_url: imageUrl,
        }),
      });
      const data = (await response.json()) as {
        product?: ProductRow;
        error?: string;
      };
      if (!response.ok || !data.product) {
        throw new Error(data.error ?? "Failed to create product.");
      }
      setProducts((current) => [data.product as ProductRow, ...current]);
      setNewProduct(EMPTY_PRODUCT_FORM);
      setNewImage(null);
      setSuccess("Product added.");
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Failed to create product.");
    } finally {
      setSubmitting(false);
    }
  };

  const startEditing = (product: ProductRow) => {
    setEditingProductId(product.id);
    setEditProduct({
      name: product.name,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      variants: product.sizes_or_shades.join(", "),
      description: product.description,
    });
    setEditImage(null);
  };

  const handleUpdateProduct = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingProductId) return;
    setSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const imageUrl = editImage
        ? await uploadProductImage(editImage)
        : undefined;
      const response = await fetch(
        `/api/admin/products/${editingProductId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editProduct.name,
            category: editProduct.category,
            price: Number(editProduct.price),
            stock: Number(editProduct.stock),
            sizes_or_shades: parseVariants(editProduct.variants),
            description: editProduct.description,
            ...(imageUrl ? { image_url: imageUrl } : {}),
          }),
        }
      );
      const data = (await response.json()) as {
        product?: ProductRow;
        error?: string;
      };
      if (!response.ok || !data.product) {
        throw new Error(data.error ?? "Failed to update product.");
      }
      setProducts((current) =>
        current.map((product) =>
          product.id === data.product?.id ? data.product : product
        )
      );
      setStockDrafts((current) => ({
        ...current,
        [data.product?.id ?? editingProductId]: String(data.product?.stock ?? 0),
      }));
      setEditingProductId(null);
      setSuccess("Product updated.");
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Failed to update product.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    setErrorMessage(null);
    setStatusMessage(null);
    const response = await fetch(`/api/admin/products/${productId}`, {
      method: "DELETE",
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setFailure(data.error ?? "Failed to delete product.");
      return;
    }
    setProducts((current) =>
      current.filter((product) => product.id !== productId)
    );
    setSuccess("Product deleted.");
  };

  const handleStockSave = async (productId: string) => {
    const stock = Number(stockDrafts[productId]);
    if (!Number.isInteger(stock) || stock < 0) {
      setFailure("Stock must be a whole number of zero or more.");
      return;
    }
    const response = await fetch(`/api/admin/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stock }),
    });
    const data = (await response.json()) as {
      product?: ProductRow;
      error?: string;
    };
    if (!response.ok || !data.product) {
      setFailure(data.error ?? "Failed to save stock.");
      return;
    }
    setProducts((current) =>
      current.map((product) =>
        product.id === productId ? data.product as ProductRow : product
      )
    );
    setStockDrafts((current) => ({
      ...current,
      [productId]: String(data.product?.stock ?? stock),
    }));
    setSuccess("Stock saved.");
  };

  const tabHeading: Record<DashTab, string> = {
    overview: "Overview",
    orders: "Orders",
    customers: "Customers",
    inventory: "Inventory",
    products: "Products",
    coupons: "Coupons",
  };

  return (
    <div className="admin-clay min-h-[calc(100vh-5rem)] flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 shrink-0 bg-primary text-on-primary p-gutter-lg flex flex-col justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-lg">
          <div>
            <span className="font-headline text-title-md tracking-widest block">
              NAINTRAM
            </span>
            <span className="font-body text-label-md text-accent">
              Admin Studio · {adminName || "Admin"}
            </span>
          </div>
          <nav
            aria-label="Dashboard Navigation"
            className="flex lg:flex-col gap-gutter-xs overflow-x-auto"
            role="tablist"
          >
            {(
              [
                ["overview", "Overview"],
                ["orders", "Orders"],
                ["customers", "Customers"],
                ["inventory", "Inventory"],
                ["products", "Products"],
                ["coupons", "Coupons"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeTab === id}
                onClick={() => setActiveTab(id)}
                className={`rounded-full px-gutter-md py-gutter-sm font-body text-label-lg text-left shrink-0 cursor-pointer ${
                  activeTab === id
                    ? "bg-highlight text-on-highlight"
                    : "text-on-primary hover:bg-surface-card hover:text-on-surface"
                }`}
              >
                <span className="flex items-center gap-gutter-xs">
                  {label}
                  {id === "inventory" && lowStockCount > 0 && (
                    <span className="rounded-full bg-error text-on-error px-gutter-xs py-0.5 font-body text-label-sm">
                      {lowStockCount}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </nav>
        </div>
        <form action="/auth/signout" method="post">
          <Button type="submit" variant="primary" size="sm" fullWidth>
            Sign Out
          </Button>
        </form>
      </aside>

      <div className="flex-1 p-gutter-md md:p-gutter-xl max-w-6xl">
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mb-gutter-xl">
          {tabHeading[activeTab]}
        </h1>

        {errorMessage && (
          <div role="alert" className="mb-gutter-lg rounded-md border border-error bg-error/10 p-gutter-md text-error">
            {errorMessage}
          </div>
        )}
        {statusMessage && (
          <div role="status" className="mb-gutter-lg rounded-md bg-success/10 p-gutter-md text-success">
            {statusMessage}
          </div>
        )}

        {activeTab === "overview" && (
          <section className="flex flex-col gap-gutter-xl">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs">
                {([7, 30, 90] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setDateRange(days)}
                    className={`rounded-full px-gutter-md py-gutter-xs font-body text-label-md ${
                      dateRange === days
                        ? "bg-primary text-on-primary"
                        : "border border-outline"
                    }`}
                  >
                    {days} days
                  </button>
                ))}
              </div>
              <div className="flex gap-gutter-sm">
                <a href="/api/admin/export?type=orders" className="font-body text-label-md underline">
                  Export orders
                </a>
                <a href="/api/admin/export?type=customers" className="font-body text-label-md underline">
                  Export customers
                </a>
                <a href="/api/admin/export?type=inventory" className="font-body text-label-md underline">
                  Export inventory
                </a>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              <article className="rounded-lg bg-surface-card p-gutter-lg shadow-soft">
                <p className="font-body text-label-md text-on-surface-muted">Total Revenue</p>
                <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                  {formatINR(totalRevenue)}
                </p>
              </article>
              <article className="rounded-lg bg-surface-card p-gutter-lg shadow-soft">
                <p className="font-body text-label-md text-on-surface-muted">Average Order Value</p>
                <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                  {formatINR(averageOrderValue)}
                </p>
              </article>
              <article className="rounded-lg bg-surface-card p-gutter-lg shadow-soft">
                <p className="font-body text-label-md text-on-surface-muted">Orders</p>
                <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                  {orders.length}
                </p>
                <p className="font-body text-body-sm text-on-surface-muted">
                  {placedCount} placed · {deliveredCount} delivered
                </p>
              </article>
              <article className="rounded-lg bg-surface-card p-gutter-lg shadow-soft">
                <p className="font-body text-label-md text-on-surface-muted">Catalog</p>
                <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                  {products.length}
                </p>
                <p className="font-body text-body-sm text-on-surface-muted">
                  {profiles.length} customer profiles
                </p>
              </article>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-lg">
              <article className="rounded-lg bg-surface-card p-gutter-lg shadow-soft">
                <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">
                  Last {dateRange} Days Sales
                </h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={salesChart}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--color-rose-mid)"
                      />
                      <XAxis
                        dataKey="day"
                        stroke="var(--color-rose-mid)"
                        tick={{ fill: "var(--color-ink)" }}
                      />
                      <YAxis
                        tickFormatter={(value) => `₹${value}`}
                        stroke="var(--color-rose-mid)"
                        tick={{ fill: "var(--color-ink)" }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--color-blush)",
                          borderColor: "var(--color-rose-mid)",
                          color: "var(--color-ink)",
                        }}
                        formatter={(value) => [
                          formatINR(Number(value)),
                          "Sales",
                        ]}
                      />
                      <Line
                        type="monotone"
                        dataKey="sales"
                        stroke="var(--color-rose-deep)"
                        strokeWidth={3}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </article>

              <article className="rounded-lg bg-surface-card p-gutter-lg shadow-soft">
                <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">
                  Sales by Category
                </h2>
                <div className="flex flex-col gap-gutter-sm">
                  {(["clothing", "cosmetics"] as const).map((category) => (
                    <div key={category} className="flex justify-between rounded-md bg-surface-tint p-gutter-md">
                      <span className="font-body text-body-md capitalize">{category}</span>
                      <span className="font-body text-label-lg tabular-nums">
                        {formatINR(categorySales[category])}
                      </span>
                    </div>
                  ))}
                </div>
              </article>

              <article className="rounded-lg bg-surface-card p-gutter-lg shadow-soft">
                <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">
                  Top 3 Products
                </h2>
                {topProducts.length === 0 ? (
                  <p className="font-body text-body-md text-on-surface-muted">
                    No sales yet.
                  </p>
                ) : (
                  <div className="flex flex-col gap-gutter-sm">
                    {topProducts.map((product, index) => (
                      <div
                        key={product.name}
                        className="flex items-center justify-between rounded-md bg-surface-tint p-gutter-md"
                      >
                        <span className="font-body text-body-md text-on-surface">
                          {index + 1}. {product.name}
                        </span>
                        <span className="font-body text-label-lg text-on-surface tabular-nums">
                          {product.quantity} sold
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            </div>
          </section>
        )}

        {activeTab === "orders" && (
          <section className="rounded-lg bg-surface-card p-gutter-lg shadow-soft">
            <label className="flex flex-col gap-gutter-xs mb-gutter-lg">
              <span className="font-body text-label-md text-on-surface">
                Search order ID or customer name
              </span>
              <input
                type="search"
                value={orderSearch}
                onChange={(event) => setOrderSearch(event.target.value)}
                className="w-full rounded-full border border-outline px-gutter-md py-gutter-sm"
              />
            </label>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="font-body text-label-md text-on-surface-muted">
                  <tr>
                    <th className="py-gutter-sm">Order</th>
                    <th className="py-gutter-sm">Customer</th>
                    <th className="py-gutter-sm">Date</th>
                    <th className="py-gutter-sm">Total</th>
                    <th className="py-gutter-sm">Status</th>
                  </tr>
                </thead>
                <tbody className="font-body text-body-sm text-on-surface divide-y divide-outline-subtle">
                  {filteredOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="py-gutter-md tabular-nums">
                        <Link href={`/admin/orders/${order.id}`} className="underline">
                          {order.id.slice(0, 8)}
                        </Link>
                      </td>
                      <td className="py-gutter-md">
                        {profileMap.get(order.user_id)?.name ??
                          order.address.fullName ??
                          "Customer"}
                      </td>
                      <td className="py-gutter-md tabular-nums">
                        {new Date(order.created_at).toLocaleDateString("en-IN")}
                      </td>
                      <td className="py-gutter-md tabular-nums">
                        {formatINR(Number(order.total))}
                      </td>
                      <td className="py-gutter-md">
                        <select
                          aria-label={`Status for order ${order.id}`}
                          value={order.status}
                          onChange={(event) =>
                            handleOrderStatusChange(
                              order.id,
                              event.target.value as OrderStatus
                            )
                          }
                          className="rounded-full border border-outline px-gutter-sm py-1"
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                        {order.status !== "Cancelled" &&
                          order.status !== "Refunded" &&
                          order.status !== "Delivered" && (
                            <button
                              type="button"
                              onClick={() => handleCancelOrder(order.id)}
                              className="ml-gutter-sm font-body text-label-md text-error underline"
                            >
                              Cancel &amp; refund
                            </button>
                          )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === "customers" && (
          <section className="flex flex-col gap-gutter-lg">
            {profiles.filter((profile) => profile.role === "customer").map((profile) => {
              const customerOrders = orders.filter(
                (order) => order.user_id === profile.id
              );
              return (
                <article key={profile.id} className="rounded-lg bg-surface-card p-gutter-lg shadow-soft">
                  <div className="flex items-center justify-between gap-gutter-md border-b border-outline-subtle pb-gutter-sm">
                    <div>
                      <h2 className="font-headline text-title-md text-on-surface">
                        {profile.name || "Unnamed customer"}
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        {profile.phone || "No phone"} · {customerOrders.length} orders
                      </p>
                    </div>
                    <span className="rounded-full bg-surface-tint px-gutter-sm py-gutter-xs">
                      {profile.role}
                    </span>
                  </div>
                  {customerOrders.length > 0 && (
                    <div className="pt-gutter-sm flex flex-col gap-gutter-xs">
                      {customerOrders.map((order) => (
                        <div key={order.id} className="flex justify-between font-body text-body-sm">
                          <span>{order.id.slice(0, 8)} · {order.status}</span>
                          <span>{formatINR(Number(order.total))}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}

        {activeTab === "inventory" && (
          <section className="rounded-lg bg-surface-card p-gutter-lg shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-lg">
              <label className="flex items-center gap-gutter-sm font-body text-body-sm">
                <input
                  type="checkbox"
                  checked={lowStockOnly}
                  onChange={(event) => setLowStockOnly(event.target.checked)}
                />
                Low stock only
              </label>
              <div className="flex items-center gap-gutter-sm">
                <label className="font-body text-label-md">
                  Threshold
                  <input
                    type="number"
                    min="0"
                    value={threshold}
                    onChange={(event) => setThreshold(Number(event.target.value))}
                    className="ml-gutter-sm w-20 rounded-full border border-outline px-gutter-sm py-gutter-xs"
                  />
                </label>
                <Button type="button" variant="secondary" size="sm" onClick={handleSaveThreshold}>
                  Save
                </Button>
              </div>
            </div>
            <div className="divide-y divide-outline-subtle">
              {products
                .filter((product) => !lowStockOnly || product.stock <= threshold)
                .map((product) => (
                <div key={product.id} className="py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
                  <div>
                    <p className="font-body text-body-md font-medium">{product.name}</p>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {product.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-gutter-sm">
                    <input
                      type="number"
                      min="0"
                      aria-label={`Stock for ${product.name}`}
                      value={stockDrafts[product.id] ?? String(product.stock)}
                      onChange={(event) =>
                        setStockDrafts((current) => ({
                          ...current,
                          [product.id]: event.target.value,
                        }))
                      }
                      className="w-24 rounded-full border border-outline px-gutter-md py-gutter-sm tabular-nums"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleStockSave(product.id)}
                    >
                      Save
                    </Button>
                  </div>
                </div>
                ))}
            </div>
          </section>
        )}

        {activeTab === "products" && (
          <section className="flex flex-col gap-gutter-xl">
            <form
              onSubmit={handleCreateProduct}
              className="rounded-lg bg-surface-card p-gutter-lg shadow-soft grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
            >
              <h2 className="font-headline text-headline-sm md:col-span-2">Add Product</h2>
              <input
                required
                value={newProduct.name}
                onChange={(event) => setNewProduct({ ...newProduct, name: event.target.value })}
                placeholder="Product name"
                className="rounded-full border border-outline px-gutter-md py-gutter-sm"
              />
              <select
                value={newProduct.category}
                onChange={(event) => setNewProduct({ ...newProduct, category: event.target.value as ProductCategory })}
                className="rounded-full border border-outline px-gutter-md py-gutter-sm"
              >
                <option value="clothing">Clothing</option>
                <option value="cosmetics">Cosmetics</option>
              </select>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={newProduct.price}
                onChange={(event) => setNewProduct({ ...newProduct, price: event.target.value })}
                placeholder="Price"
                className="rounded-full border border-outline px-gutter-md py-gutter-sm"
              />
              <input
                required
                type="number"
                min="0"
                value={newProduct.stock}
                onChange={(event) => setNewProduct({ ...newProduct, stock: event.target.value })}
                placeholder="Stock"
                className="rounded-full border border-outline px-gutter-md py-gutter-sm"
              />
              <input
                value={newProduct.variants}
                onChange={(event) => setNewProduct({ ...newProduct, variants: event.target.value })}
                placeholder="Sizes or shades, comma-separated"
                className="md:col-span-2 rounded-full border border-outline px-gutter-md py-gutter-sm"
              />
              <textarea
                value={newProduct.description}
                onChange={(event) => setNewProduct({ ...newProduct, description: event.target.value })}
                placeholder="Description"
                className="md:col-span-2 rounded-lg border border-outline px-gutter-md py-gutter-sm"
              />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setNewImage(event.target.files?.[0] ?? null)}
                className="md:col-span-2"
              />
              <div>
                <Button type="submit" variant="primary" size="md" disabled={submitting}>
                  {submitting ? "Saving..." : "Add Product"}
                </Button>
              </div>
            </form>

            {editingProductId && (
              <form
                onSubmit={handleUpdateProduct}
                className="rounded-lg bg-surface-card p-gutter-lg shadow-soft grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
              >
                <h2 className="font-headline text-headline-sm md:col-span-2">Edit Product</h2>
                <input
                  required
                  value={editProduct.name}
                  onChange={(event) => setEditProduct({ ...editProduct, name: event.target.value })}
                  className="rounded-full border border-outline px-gutter-md py-gutter-sm"
                />
                <select
                  value={editProduct.category}
                  onChange={(event) => setEditProduct({ ...editProduct, category: event.target.value as ProductCategory })}
                  className="rounded-full border border-outline px-gutter-md py-gutter-sm"
                >
                  <option value="clothing">Clothing</option>
                  <option value="cosmetics">Cosmetics</option>
                </select>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={editProduct.price}
                  onChange={(event) => setEditProduct({ ...editProduct, price: event.target.value })}
                  className="rounded-full border border-outline px-gutter-md py-gutter-sm"
                />
                <input
                  required
                  type="number"
                  min="0"
                  value={editProduct.stock}
                  onChange={(event) => setEditProduct({ ...editProduct, stock: event.target.value })}
                  className="rounded-full border border-outline px-gutter-md py-gutter-sm"
                />
                <input
                  value={editProduct.variants}
                  onChange={(event) => setEditProduct({ ...editProduct, variants: event.target.value })}
                  className="md:col-span-2 rounded-full border border-outline px-gutter-md py-gutter-sm"
                />
                <textarea
                  value={editProduct.description}
                  onChange={(event) => setEditProduct({ ...editProduct, description: event.target.value })}
                  className="md:col-span-2 rounded-lg border border-outline px-gutter-md py-gutter-sm"
                />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => setEditImage(event.target.files?.[0] ?? null)}
                  className="md:col-span-2"
                />
                <div className="flex gap-gutter-sm">
                  <Button type="submit" variant="primary" size="md" disabled={submitting}>
                    Save Changes
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={() => setEditingProductId(null)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}

            <div className="rounded-lg bg-surface-card p-gutter-lg shadow-soft divide-y divide-outline-subtle">
              {products.map((product) => (
                <div key={product.id} className="py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
                  <div className="flex items-center gap-gutter-md">
                    {product.image_url && (
                      <Image
                        src={product.image_url}
                        alt={product.name}
                        width={64}
                        height={64}
                        sizes="64px"
                        loading="lazy"
                        className="w-16 h-16 rounded-md object-cover"
                      />
                    )}
                    <div>
                      <p className="font-body text-body-md font-medium">{product.name}</p>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        {formatINR(Number(product.price))} · Stock {product.stock}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-gutter-sm">
                    <Button type="button" variant="secondary" size="sm" onClick={() => startEditing(product)}>
                      Edit
                    </Button>
                    <Button type="button" variant="secondary" size="sm" onClick={() => handleDeleteProduct(product.id)}>
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === "coupons" && (
          <section className="flex flex-col gap-gutter-xl">
            <form
              onSubmit={handleCouponSubmit}
              className="rounded-lg bg-surface-card p-gutter-lg shadow-soft grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
            >
              <h2 className="font-headline text-headline-sm md:col-span-2">Create Coupon</h2>
              <input
                required
                value={couponDraft.code}
                onChange={(event) =>
                  setCouponDraft({ ...couponDraft, code: event.target.value.toUpperCase() })
                }
                placeholder="Code"
                className="rounded-full border border-outline px-gutter-md py-gutter-sm"
              />
              <select
                value={couponDraft.type}
                onChange={(event) =>
                  setCouponDraft({
                    ...couponDraft,
                    type: event.target.value as "percent" | "flat",
                  })
                }
                className="rounded-full border border-outline px-gutter-md py-gutter-sm"
              >
                <option value="percent">Percent</option>
                <option value="flat">Flat</option>
              </select>
              <input
                required
                type="number"
                min="0"
                value={couponDraft.value}
                onChange={(event) =>
                  setCouponDraft({ ...couponDraft, value: event.target.value })
                }
                placeholder="Value"
                className="rounded-full border border-outline px-gutter-md py-gutter-sm"
              />
              <input
                type="number"
                min="0"
                value={couponDraft.min_order}
                onChange={(event) =>
                  setCouponDraft({ ...couponDraft, min_order: event.target.value })
                }
                placeholder="Minimum order"
                className="rounded-full border border-outline px-gutter-md py-gutter-sm"
              />
              <input
                required
                type="number"
                min="1"
                value={couponDraft.max_uses}
                onChange={(event) =>
                  setCouponDraft({ ...couponDraft, max_uses: event.target.value })
                }
                placeholder="Maximum uses"
                className="rounded-full border border-outline px-gutter-md py-gutter-sm"
              />
              <input
                type="datetime-local"
                value={couponDraft.expires_at}
                onChange={(event) =>
                  setCouponDraft({ ...couponDraft, expires_at: event.target.value })
                }
                className="rounded-full border border-outline px-gutter-md py-gutter-sm"
              />
              <div className="md:col-span-2">
                <Button type="submit" variant="primary" size="md">
                  Create Coupon
                </Button>
              </div>
            </form>

            <div className="rounded-lg bg-surface-card p-gutter-lg shadow-soft divide-y divide-outline-subtle">
              {coupons.map((coupon) => (
                <div key={coupon.code} className="py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
                  <div>
                    <p className="font-body text-body-md font-medium">{coupon.code}</p>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {coupon.type === "percent" ? `${coupon.value}%` : formatINR(coupon.value)}
                      {" · "}Uses {coupon.used_count}/{coupon.max_uses}
                      {" · "}Min {formatINR(coupon.min_order)}
                    </p>
                  </div>
                  <div className="flex gap-gutter-sm">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleCouponEdit(coupon)}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleCouponToggle(coupon)}
                    >
                      {coupon.active ? "Deactivate" : "Activate"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
