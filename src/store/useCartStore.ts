"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { getDefaultVariant, type Product, type ProductCategory } from "@/data/catalog";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  category: ProductCategory;
  price: number;
  image: string;
  variant: string;
  quantity: number;
  stock: number;
}

interface AddResult {
  added: number;
  reason?: string;
}

interface CartStoreState {
  items: CartItem[];
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  addItem: (product: Product, variant?: string, requestedQty?: number) => AddResult;
  updateQuantity: (productId: string, variant: string, delta: number) => void;
  removeItem: (productId: string, variant: string) => void;
  clearCart: () => void;
  getTotalForProduct: (productId: string) => number;
}

export const useCartStore = create<CartStoreState>()(
  persist(
    (set, get) => ({
      items: [],
      hasHydrated: false,
      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),

      getTotalForProduct: (productId) =>
        get().items.reduce(
          (sum, item) => (item.productId === productId ? sum + item.quantity : sum),
          0
        ),

      addItem: (product, variant, requestedQty = 1) => {
        if (product.stock <= 0) {
          return { added: 0, reason: "Out of stock" };
        }

        const requiresVariant =
          (product.sizes?.length ?? 0) > 1 ||
          (product.shades?.length ?? 0) > 1;
        if (requiresVariant && !variant?.trim()) {
          return {
            added: 0,
            reason:
              (product.sizes?.length ?? 0) > 1
                ? "Select a size"
                : "Select a shade",
          };
        }

        const resolvedVariant = variant?.trim() || getDefaultVariant(product);
        const currentItems = get().items;
        const totalForProduct = currentItems.reduce(
          (sum, item) => (item.productId === product.id ? sum + item.quantity : sum),
          0
        );

        const remainingStock = Math.max(0, product.stock - totalForProduct);
        if (remainingStock <= 0) {
          return { added: 0, reason: `Only ${product.stock} in stock` };
        }

        const qtyToAdd = Math.max(1, Math.min(requestedQty, remainingStock));
        const existingIdx = currentItems.findIndex(
          (item) =>
            item.productId === product.id && item.variant === resolvedVariant
        );

        const updatedItems =
          existingIdx >= 0
            ? currentItems.map((item, idx) =>
                idx === existingIdx
                  ? {
                      ...item,
                      quantity: item.quantity + qtyToAdd,
                      stock: product.stock,
                      price: product.price,
                      image: product.image,
                    }
                  : item
              )
            : [
                ...currentItems,
                {
                  productId: product.id,
                  slug: product.slug,
                  name: product.name,
                  category: product.category,
                  price: product.price,
                  image: product.image,
                  variant: resolvedVariant,
                  quantity: qtyToAdd,
                  stock: product.stock,
                },
              ];

        set({ items: updatedItems });
        return { added: qtyToAdd };
      },

      updateQuantity: (productId, variant, delta) => {
        const currentItems = get().items;
        const target = currentItems.find(
          (item) => item.productId === productId && item.variant === variant
        );
        if (!target) return;

        if (delta > 0) {
          const totalForProduct = currentItems.reduce(
            (sum, item) => (item.productId === productId ? sum + item.quantity : sum),
            0
          );
          const remaining = Math.max(0, target.stock - totalForProduct);
          if (remaining <= 0) return;
          const allowedDelta = Math.min(delta, remaining);
          set({
            items: currentItems.map((item) =>
              item.productId === productId && item.variant === variant
                ? { ...item, quantity: item.quantity + allowedDelta }
                : item
            ),
          });
          return;
        }

        set({
          items: currentItems
            .map((item) =>
              item.productId === productId && item.variant === variant
                ? { ...item, quantity: item.quantity + delta }
                : item
            )
            .filter((item) => item.quantity > 0),
        });
      },

      removeItem: (productId, variant) =>
        set({
          items: get().items.filter(
            (item) => !(item.productId === productId && item.variant === variant)
          ),
        }),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: "naintram-cart-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
