"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  getDefaultVariant,
  getVariantStock,
  type Product,
  type ProductCategory,
  type ProductVariant,
} from "@/data/catalog";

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

interface SearchProduct {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  price: number;
  image: string;
  stock: number;
  variants?: ProductVariant[];
}

interface CartStoreState {
  items: CartItem[];
  hasHydrated: boolean;
  legacyItemsReconciled: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  reconcileLegacyItems: () => Promise<void>;
  addItem: (product: Product, variant?: string, requestedQty?: number) => AddResult;
  updateQuantity: (productId: string, variant: string, delta: number) => void;
  removeItem: (productId: string, variant: string) => void;
  clearCart: () => void;
  getTotalForProduct: (productId: string) => number;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const useCartStore = create<CartStoreState>()(
  persist(
    (set, get) => ({
      items: [],
      hasHydrated: false,
      legacyItemsReconciled: false,
      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
      reconcileLegacyItems: async () => {
        const state = get();
        if (state.legacyItemsReconciled) return;
        set({ legacyItemsReconciled: true });

        const legacyItems = state.items.filter(
          (item) =>
            !UUID_REGEX.test(item.productId) ||
            !Number.isFinite(Number(item.stock))
        );
        if (legacyItems.length === 0) return;

        const resolvedItems = await Promise.all(
          legacyItems.map(async (item) => {
            try {
              const response = await fetch(
                `/api/search?q=${encodeURIComponent(item.name)}`
              );
              if (!response.ok) return item;
              const data = (await response.json()) as {
                products?: SearchProduct[];
              };
              const product = data.products?.find(
                (candidate) =>
                  candidate.name.toLowerCase() === item.name.toLowerCase()
              );
              if (!product) return item;

              return {
                ...item,
                productId: product.id,
                slug: product.slug,
                price: product.price,
                image: product.image,
                stock:
                  product.variants?.find(
                    (variant) => variant.sizeOrShade === item.variant
                  )?.stock ?? product.stock,
              };
            } catch {
              return item;
            }
          })
        );

        const resolvedByKey = new Map(
          legacyItems.map((item, index) => [
            `${item.productId}-${item.variant}`,
            resolvedItems[index],
          ])
        );
        const reconciledItems = state.items.map(
            (item) =>
              resolvedByKey.get(`${item.productId}-${item.variant}`) ??
              item
          );
        const mergedItems: CartItem[] = [];
        for (const item of reconciledItems) {
          const existingIndex = mergedItems.findIndex(
            (candidate) =>
              candidate.productId === item.productId &&
              candidate.variant === item.variant
          );
          if (existingIndex < 0) {
            mergedItems.push(item);
            continue;
          }

          const existing = mergedItems[existingIndex];
          mergedItems[existingIndex] = {
            ...existing,
            quantity: Math.min(
              existing.quantity + item.quantity,
              item.stock
            ),
            stock: item.stock,
            price: item.price,
            image: item.image,
          };
        }
        set({ items: mergedItems });
      },

      getTotalForProduct: (productId) =>
        get().items.reduce(
          (sum, item) => (item.productId === productId ? sum + item.quantity : sum),
          0
        ),

      addItem: (product, variant, requestedQty = 1) => {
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
        const variantStock = getVariantStock(product, resolvedVariant);
        if (variantStock <= 0) {
          return { added: 0, reason: "Out of stock" };
        }

        const currentItems = get().items;
        const currentForVariant = currentItems.reduce(
          (sum, item) =>
            item.productId === product.id && item.variant === resolvedVariant
              ? sum + item.quantity
              : sum,
          0
        );

        const remainingStock = Math.max(0, variantStock - currentForVariant);
        if (remainingStock <= 0) {
          return { added: 0, reason: `Only ${variantStock} in stock` };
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
                      stock: variantStock,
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
                  stock: variantStock,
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
          const remaining = Math.max(0, target.stock - target.quantity);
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
