import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { formatINR } from "@/data/catalog";
import { getAuthenticatedProfile } from "@/lib/supabase/admin-auth";
import { createServiceClient } from "@/lib/supabase/service";
import type {
  AdminOrderRow,
  OrderStatusHistoryRow,
  ProfileRow,
} from "@/lib/supabase/types";

export const instant = false;

export const metadata: Metadata = createPageMetadata({
  title: "Order Detail",
  description: "Protected NAINTRAM order detail.",
  path: "/admin",
  noIndex: true,
});

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { supabase, user, profile } = await getAuthenticatedProfile();
  if (!supabase || !user) {
    redirect("/login?redirect=/admin");
  }
  if (!profile || profile.role !== "admin") {
    redirect("/");
  }

  const { id } = await params;
  const [{ data: order }, { data: history }, { data: customer }] =
    await Promise.all([
      supabase
        .from("orders")
        .select("*, order_items(*, products(name, image_url, category))")
        .eq("id", id)
        .maybeSingle<AdminOrderRow>(),
      supabase
        .from("order_status_history")
        .select("*")
        .eq("order_id", id)
        .order("created_at", { ascending: true }),
      supabase
        .from("profiles")
        .select("id,name,phone,role,created_at,updated_at")
        .eq("id", (await supabase.from("orders").select("user_id").eq("id", id).maybeSingle()).data?.user_id ?? "")
        .maybeSingle<ProfileRow>(),
    ]);

  if (!order) notFound();

  const service = createServiceClient();
  const { data: authData } = await service.auth.admin.getUserById(order.user_id);

  return (
    <div className="max-w-5xl mx-auto px-gutter-md md:px-gutter-xl py-section">
      <Link
        href="/admin"
        className="font-body text-label-md text-on-surface underline"
      >
        ← Back to admin
      </Link>
      <div className="mt-gutter-lg rounded-lg bg-surface-card p-gutter-lg md:p-gutter-xl shadow-soft flex flex-col gap-gutter-xl">
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div>
            <span className="font-body text-label-md text-on-surface-muted uppercase">
              Order detail
            </span>
            <h1 className="font-headline text-headline-md text-on-surface tabular-nums">
              {order.id}
            </h1>
          </div>
          <span className="rounded-full bg-primary text-on-primary px-gutter-md py-gutter-xs font-body text-label-md">
            {order.status}
          </span>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          <div>
            <h2 className="font-headline text-title-md text-on-surface">Customer</h2>
            <p className="font-body text-body-sm text-on-surface-muted mt-gutter-xs">
              {customer?.name || "Unnamed customer"}
              <br />
              {authData.user?.email ?? "No email"}
              <br />
              {customer?.phone ?? "No phone"}
            </p>
          </div>
          <div>
            <h2 className="font-headline text-title-md text-on-surface">Payment</h2>
            <p className="font-body text-body-sm text-on-surface-muted mt-gutter-xs tabular-nums">
              Razorpay order: {order.razorpay_order_id ?? "—"}
              <br />
              Payment: {order.razorpay_payment_id ?? "—"}
              <br />
              Total: {formatINR(Number(order.total))}
            </p>
          </div>
        </section>

        <section>
          <h2 className="font-headline text-title-md text-on-surface">Delivery address</h2>
          <p className="font-body text-body-sm text-on-surface-muted mt-gutter-xs">
            {order.address.fullName}
            <br />
            {order.address.line}
            <br />
            {order.address.city}, {order.address.state} {order.address.pin}
            <br />
            {order.address.phone}
          </p>
        </section>

        <section>
          <h2 className="font-headline text-title-md text-on-surface">Items</h2>
          <div className="mt-gutter-sm divide-y divide-outline-subtle">
            {order.order_items.map((item) => (
              <div key={item.id} className="py-gutter-sm flex justify-between gap-gutter-md">
                <span className="font-body text-body-sm text-on-surface">
                  {item.products?.name ?? "Product"}
                  {item.size_or_shade ? ` (${item.size_or_shade})` : ""} × {item.qty}
                </span>
                <span className="font-body text-body-sm tabular-nums">
                  {formatINR(Number(item.price) * item.qty)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-headline text-title-md text-on-surface">Status timeline</h2>
          <div className="mt-gutter-sm flex flex-col gap-gutter-sm">
            {(history as OrderStatusHistoryRow[] | null)?.map((entry) => (
              <div key={entry.id} className="rounded-md bg-surface-tint p-gutter-sm">
                <span className="font-body text-label-md text-on-surface">
                  {entry.status}
                </span>
                <span className="font-body text-label-sm text-on-surface-muted ml-gutter-sm">
                  {new Date(entry.created_at).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
