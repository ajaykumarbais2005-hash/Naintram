import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { getAuthenticatedProfile } from "@/lib/supabase/admin-auth";
import type {
  AdminOrderRow,
  CouponRow,
  ProductRow,
  ProfileRow,
} from "@/lib/supabase/types";

export const metadata: Metadata = createPageMetadata({
  title: "Admin Studio",
  description: "Protected NAINTRAM operations dashboard.",
  path: "/admin",
  noIndex: true,
});

async function AdminGate() {
  const { supabase, user, profile } = await getAuthenticatedProfile();

  if (!supabase || !user) {
    redirect("/login?redirect=/admin");
  }

  if (!profile || profile.role !== "admin") {
    redirect("/");
  }

  const [
    { data: products },
    { data: orders },
    { data: profiles },
    { data: coupons },
    { data: settings },
  ] = await Promise.all([
    supabase.from("products").select("*").order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("*, order_items(*, products(name, image_url, category))")
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("id, name, phone, role, created_at, updated_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("coupons")
      .select("*")
      .order("code", { ascending: true }),
    supabase
      .from("admin_settings")
      .select("key,value")
      .eq("key", "low_stock_threshold")
      .maybeSingle(),
  ]);

  return (
    <AdminDashboardClient
      adminName={profile.name}
      initialProducts={(products as ProductRow[] | null) ?? []}
      initialOrders={(orders as AdminOrderRow[] | null) ?? []}
      initialProfiles={(profiles as ProfileRow[] | null) ?? []}
      initialCoupons={(coupons as CouponRow[] | null) ?? []}
      lowStockThreshold={settings?.value ?? 5}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-gutter-xl py-section font-body text-body-md text-on-surface-muted">
          Verifying admin session...
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  );
}
