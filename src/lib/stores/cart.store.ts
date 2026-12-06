"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CartItemDTO } from "@/types";

interface CartState {
  items: CartItemDTO[];
  hasHydrated: boolean;
  syncedUserId: string | null;
  setHasHydrated: (hydrated: boolean) => void;
  setSyncedUserId: (userId: string | null) => void;
  setItems: (items: CartItemDTO[]) => void;
  addItem: (item: CartItemDTO) => CartItemDTO[];
  removeItem: (productId: string, variant: string) => CartItemDTO[];
  increaseQuantity: (productId: string, variant: string) => CartItemDTO[];
  decreaseQuantity: (productId: string, variant: string) => CartItemDTO[];
  clearCart: () => CartItemDTO[];
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      hasHydrated: false,
      syncedUserId: null,

      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
      setSyncedUserId: (userId) => set({ syncedUserId: userId }),
      setItems: (items) => set({ items }),

      addItem: (incoming) => {
        if (incoming.stock <= 0) {
          return get().items;
        }
        const current = get().items;
        const variant = incoming.variant || "Standard";
        const idx = current.findIndex(
          (i) => i.productId === incoming.productId && i.variant === variant
        );

        let nextItems: CartItemDTO[];
        if (idx >= 0) {
          nextItems = current.map((item, i) => {
            if (i !== idx) return item;
            const maxStock = Math.max(1, incoming.stock);
            const nextQty = Math.min(
              maxStock,
              Math.max(1, item.quantity + Math.max(1, incoming.quantity))
            );
            return {
              ...item,
              price: incoming.price,
              stock: incoming.stock,
              image: incoming.image,
              name: incoming.name,
              quantity: nextQty,
            };
          });
        } else {
          const initialQty = Math.min(
            Math.max(1, incoming.stock),
            Math.max(1, incoming.quantity)
          );
          nextItems = [
            ...current,
            {
              ...incoming,
              variant,
              quantity: initialQty,
            },
          ];
        }

        set({ items: nextItems });
        return nextItems;
      },

      removeItem: (productId, variant) => {
        const nextItems = get().items.filter(
          (i) => !(i.productId === productId && i.variant === variant)
        );
        set({ items: nextItems });
        return nextItems;
      },

      increaseQuantity: (productId, variant) => {
        const nextItems = get().items.map((item) => {
          if (item.productId !== productId || item.variant !== variant) {
            return item;
          }
          const nextQty = Math.min(Math.max(1, item.stock), item.quantity + 1);
          return { ...item, quantity: nextQty };
        });
        set({ items: nextItems });
        return nextItems;
      },

      decreaseQuantity: (productId, variant) => {
        const nextItems = get().items.map((item) => {
          if (item.productId !== productId || item.variant !== variant) {
            return item;
          }
          const nextQty = Math.max(1, item.quantity - 1);
          return { ...item, quantity: nextQty };
        });
        set({ items: nextItems });
        return nextItems;
      },

      clearCart: () => {
        set({ items: [] });
        return [];
      },
    }),
    {
      name: "novacart-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        syncedUserId: state.syncedUserId,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
