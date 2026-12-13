"use client";

import { useEffect } from "react";
import type { Product } from "@/data/catalog";
import { useWishlistStore } from "@/store/useWishlistStore";

export function WishlistSessionSync({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) {
  const hasHydrated = useWishlistStore((state) => state.hasHydrated);
  const replaceItems = useWishlistStore((state) => state.replaceItems);

  useEffect(() => {
    if (!isAuthenticated || !hasHydrated) return;

    let cancelled = false;
    const sync = async () => {
      try {
        const response = await fetch("/api/wishlist");
        if (!response.ok) return;
        const data = (await response.json()) as { products?: Product[] };
        const serverItems = data.products ?? [];
        const localItems = useWishlistStore.getState().items;
        const merged = [...serverItems, ...localItems].filter(
          (item, index, items) =>
            items.findIndex((candidate) => candidate.id === item.id) === index
        );

        await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ product_ids: merged.map((item) => item.id) }),
        });

        if (!cancelled) replaceItems(merged);
      } catch {
        // Guest local wishlist remains available if server sync fails.
      }
    };

    void sync();
    return () => {
      cancelled = true;
    };
  }, [hasHydrated, isAuthenticated, replaceItems]);

  return null;
}
