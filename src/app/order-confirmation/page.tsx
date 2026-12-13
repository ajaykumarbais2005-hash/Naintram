import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/Button";
import { CheckIcon } from "@/components/Icons";
import { formatINR } from "@/data/catalog";
import { getAuthenticatedProfile } from "@/lib/supabase/admin-auth";

export const metadata: Metadata = createPageMetadata({
  title: "Order Confirmed",
  description: "Your NAINTRAM order confirmation.",
  path: "/order-confirmation",
  noIndex: true,
});

interface ConfirmationOrder {
  id: string;
  total: number;
  status: string;
  created_at: string;
  order_items: Array<{
    id: string;
    qty: number;
    size_or_shade: string | null;
    price: number;
    products: {
      name: string;
      image_url: string | null;
    } | null;
  }>;
}

async function OrderConfirmationContent({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; demo?: string; razorpay?: string }>;
}) {
  const { order: orderId, demo, razorpay } = await searchParams;
  if (demo === "1" && orderId) {
    return (
      <div className="max-w-3xl w-full mx-auto px-gutter-md md:px-gutter-xl py-section">
        <div className="rounded-lg bg-surface-card p-gutter-lg md:p-gutter-xl shadow-soft flex flex-col items-center text-center gap-gutter-lg">
          <div className="w-16 h-16 rounded-full bg-highlight text-on-highlight inline-flex items-center justify-center">
            <CheckIcon className="w-8 h-8" />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
              {razorpay === "1"
                ? "Razorpay Demo Payment"
                : "Demo Order Confirmed"}
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              {razorpay === "1" ? "Payment complete" : "Thank you"}
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              {razorpay === "1"
                ? "Your Razorpay test-mode demo payment was completed."
                : (
                    <>
                      Order{" "}
                      <span className="font-semibold text-on-surface">
                        {orderId}
                      </span>{" "}
                      was placed in local demo mode.
                    </>
                  )}
              {" "}No real money was charged.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-gutter-md">
            <Button href="/shop" variant="primary" size="md">
              Continue Shopping
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { supabase, user } = await getAuthenticatedProfile();

  if (!supabase || !user) {
    redirect("/login?redirect=/orders");
  }
  if (!orderId) {
    redirect("/orders");
  }

  const { data: order, error } = await supabase
    .from("orders")
    .select("*, order_items(*, products(name, image_url))")
    .eq("id", orderId)
    .eq("user_id", user.id)
    .maybeSingle<ConfirmationOrder>();

  if (error || !order) {
    return (
      <div className="max-w-3xl mx-auto px-gutter-md py-section">
        <div role="alert" className="rounded-lg bg-surface-card p-gutter-xl shadow-soft text-center">
          <h1 className="font-headline text-headline-md text-on-surface">
            Order not found
          </h1>
          <p className="font-body text-body-md text-on-surface-muted mt-gutter-sm">
            We could not load this order. Check My Orders for its status.
          </p>
          <div className="mt-gutter-lg">
            <Button href="/orders" variant="primary" size="md">
              View My Orders
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl w-full mx-auto px-gutter-md md:px-gutter-xl py-section">
      <div className="rounded-lg bg-surface-card p-gutter-lg md:p-gutter-xl shadow-soft flex flex-col items-center text-center gap-gutter-lg">
        <div className="w-16 h-16 rounded-full bg-highlight text-on-highlight inline-flex items-center justify-center">
          <CheckIcon className="w-8 h-8" />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-md text-on-surface-muted uppercase tracking-widest">
            Order Confirmed
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
            Thank you
          </h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Order <span className="font-semibold text-on-surface">{order.id}</span> is
            {" "}{order.status.toLowerCase()}.
          </p>
        </div>

        <div className="w-full rounded-md bg-surface-tint p-gutter-lg text-left flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between border-b border-outline-subtle pb-gutter-xs">
            <span className="font-body text-label-md text-on-surface-muted">
              Items ({order.order_items.length})
            </span>
            <span className="font-body text-label-md text-on-surface-muted tabular-nums">
              {new Date(order.created_at).toLocaleDateString("en-IN")}
            </span>
          </div>
          {order.order_items.map((item) => (
            <div key={item.id} className="flex justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-on-surface">
                {item.products?.name ?? "Product"}
                {item.size_or_shade ? ` (${item.size_or_shade})` : ""} × {item.qty}
              </span>
              <span className="font-body text-body-sm text-on-surface tabular-nums">
                {formatINR(Number(item.price) * item.qty)}
              </span>
            </div>
          ))}
          <div className="border-t border-outline-subtle pt-gutter-sm flex flex-wrap justify-between items-center gap-gutter-sm">
            <span className="font-headline text-title-md text-on-surface">
              Paid via Razorpay
            </span>
            <span className="font-headline text-headline-sm text-on-surface tabular-nums">
              {formatINR(Number(order.total))}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-xs">
          <Button href="/orders" variant="primary" size="md" className="px-gutter-xl">
            Track My Order
          </Button>
          <Button href="/shop" variant="secondary" size="md" className="px-gutter-xl">
            Continue Shopping
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; demo?: string; razorpay?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="max-w-3xl mx-auto px-gutter-md py-section font-body text-body-md text-on-surface-muted">
          Loading your order...
        </div>
      }
    >
      <OrderConfirmationContent searchParams={searchParams} />
    </Suspense>
  );
}
