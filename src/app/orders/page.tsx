import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/Button";
import { CancelOrderButton } from "@/components/CancelOrderButton";
import { formatINR } from "@/data/catalog";
import { getAuthenticatedProfile } from "@/lib/supabase/admin-auth";
import type { OrderStatus } from "@/lib/supabase/types";

export const metadata: Metadata = createPageMetadata({
  title: "My Orders",
  description: "Track your recent NAINTRAM orders.",
  path: "/orders",
  noIndex: true,
});

interface CustomerOrder {
  id: string;
  total: number;
  status: OrderStatus;
  courier_name: string | null;
  tracking_url: string | null;
  created_at: string;
  order_items: Array<{
    id: string;
    qty: number;
    size_or_shade: string | null;
    products: {
      name: string;
      image_url: string | null;
    } | null;
  }>;
}

const STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  Placed: "bg-surface-tint text-on-surface border border-outline",
  Packed: "bg-accent text-on-accent",
  Shipped: "bg-primary text-on-primary",
  Delivered: "bg-highlight text-on-highlight",
  Cancelled: "bg-error/10 text-error border border-error",
  Refunded: "bg-surface-tint text-on-surface border border-outline-subtle",
};

async function OrdersContent() {
  const { supabase, user, profile } = await getAuthenticatedProfile();
  if (!supabase || !user) {
    redirect("/login?redirect=/orders");
  }

  const { data: orders, error } = await supabase
    .from("orders")
    .select("*, order_items(*, products(name, image_url))")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className="max-w-5xl mx-auto px-gutter-md py-section">
        <div role="alert" className="rounded-lg bg-surface-card p-gutter-xl shadow-soft">
          Unable to load your orders.
        </div>
      </div>
    );
  }

  const customerOrders = (orders as CustomerOrder[] | null) ?? [];

  return (
    <div className="max-w-5xl w-full mx-auto px-gutter-md md:px-gutter-xl py-gutter-xl">
      <div className="flex items-end justify-between gap-gutter-md mb-gutter-xl">
        <div>
          <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
            {profile?.name || user.email || "NAINTRAM customer"}
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface mt-gutter-xs">
            My Orders
          </h1>
        </div>
        <Button href="/shop" variant="secondary" size="sm" className="px-gutter-lg">
          Shop Again
        </Button>
      </div>

      {customerOrders.length === 0 ? (
        <div className="rounded-lg bg-surface-card p-gutter-xl shadow-soft text-center font-body text-body-md text-on-surface-muted">
          You have no orders yet.
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-lg pb-section">
          {customerOrders.map((order) => (
            <article
              key={order.id}
              className="rounded-lg bg-surface-card p-gutter-lg md:p-gutter-xl shadow-soft flex flex-col gap-gutter-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-subtle pb-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-lg">
                  <div>
                    <span className="font-body text-label-md text-on-surface-muted">
                      Order Number
                    </span>
                    <h2 className="font-headline text-title-md text-on-surface tabular-nums">
                      {order.id}
                    </h2>
                  </div>
                  <div>
                    <span className="font-body text-label-md text-on-surface-muted">Date</span>
                    <p className="font-body text-body-sm text-on-surface tabular-nums">
                      {new Date(order.created_at).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-gutter-md">
                  <span
                    className={`rounded-full px-gutter-md py-gutter-xs font-body text-label-md ${STATUS_BADGE_CLASSES[order.status]}`}
                  >
                    {order.status}
                  </span>
                  <span className="font-body text-title-md text-on-surface tabular-nums">
                    {formatINR(Number(order.total))}
                  </span>
                  {order.status === "Placed" && (
                    <CancelOrderButton orderId={order.id} />
                  )}
                </div>
              </div>

              {order.status === "Shipped" && order.tracking_url && (
                <a
                  href={order.tracking_url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-body text-label-lg text-on-surface underline"
                >
                  Track order{order.courier_name ? ` with ${order.courier_name}` : ""}
                </a>
              )}

              <div className="flex flex-col gap-gutter-xs">
                {order.order_items.map((item) => (
                  <span key={item.id} className="font-body text-body-sm text-on-surface-muted">
                    {item.products?.name ?? "Product"}
                    {item.size_or_shade ? ` (${item.size_or_shade})` : ""} × {item.qty}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-gutter-md py-section font-body text-body-md text-on-surface-muted">
          Loading your orders...
        </div>
      }
    >
      <OrdersContent />
    </Suspense>
  );
}
