"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Product } from "@/data/catalog";

interface WishlistStoreState {
  items: Product[];
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  replaceItems: (products: Product[]) => void;
  toggleWishlist: (product: Product) => void;
  removeFromWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
}

export const useWishlistStore = create<WishlistStoreState>()(
  persist(
    (set, get) => ({
      items: [],
      hasHydrated: false,
      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
      replaceItems: (products) => set({ items: products }),

      toggleWishlist: (product) => {
        const exists = get().items.some((item) => item.id === product.id);
        const items = exists
          ? get().items.filter((item) => item.id !== product.id)
          : [...get().items, product];
        set({ items });

        if (exists) {
          fetch(`/api/wishlist?product_id=${encodeURIComponent(product.id)}`, {
            method: "DELETE",
          }).catch(() => undefined);
        } else {
          fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ product_ids: [product.id] }),
          }).catch(() => undefined);
        }
      },

      removeFromWishlist: (productId) => {
        set({
          items: get().items.filter((item) => item.id !== productId),
        });
        fetch(`/api/wishlist?product_id=${encodeURIComponent(productId)}`, {
          method: "DELETE",
        }).catch(() => undefined);
      },

      isWishlisted: (productId) =>
        get().items.some((item) => item.id === productId),
    }),
    {
      name: "naintram-wishlist-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
