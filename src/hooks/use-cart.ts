"use client";

import { useCallback } from "react";
import { useSession } from "next-auth/react";
import { useCartStore } from "@/lib/stores/cart.store";
import type { CartItemDTO } from "@/types";

async function persistCartToServer(items: CartItemDTO[]) {
  try {
    const payload = {
      replaceItems: items.map((i) => ({
        productId: i.productId,
        variant: i.variant,
        quantity: i.quantity,
      })),
    };
    const res = await fetch("/api/cart", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.data)) {
        useCartStore.getState().setItems(json.data);
      }
    }
  } catch (err) {
    console.error("Failed to sync cart to server:", err);
  }
}

export function useCart() {
  const { data: session } = useSession();
  const items = useCartStore((s) => s.items);
  const hasHydrated = useCartStore((s) => s.hasHydrated);
  const storeAdd = useCartStore((s) => s.addItem);
  const storeRemove = useCartStore((s) => s.removeItem);
  const storeInc = useCartStore((s) => s.increaseQuantity);
  const storeDec = useCartStore((s) => s.decreaseQuantity);
  const storeClear = useCartStore((s) => s.clearCart);

  const isLoggedIn = Boolean(session?.user?.id);

  const addItem = useCallback(
    async (item: CartItemDTO) => {
      const next = storeAdd(item);
      if (isLoggedIn) {
        await persistCartToServer(next);
      }
    },
    [isLoggedIn, storeAdd]
  );

  const removeItem = useCallback(
    async (productId: string, variant: string) => {
      const next = storeRemove(productId, variant);
      if (isLoggedIn) {
        await persistCartToServer(next);
      }
    },
    [isLoggedIn, storeRemove]
  );

  const increaseQuantity = useCallback(
    async (productId: string, variant: string) => {
      const next = storeInc(productId, variant);
      if (isLoggedIn) {
        await persistCartToServer(next);
      }
    },
    [isLoggedIn, storeInc]
  );

  const decreaseQuantity = useCallback(
    async (productId: string, variant: string) => {
      const next = storeDec(productId, variant);
      if (isLoggedIn) {
        await persistCartToServer(next);
      }
    },
    [isLoggedIn, storeDec]
  );

  const clearCart = useCallback(async () => {
    const next = storeClear();
    if (isLoggedIn) {
      await persistCartToServer(next);
    }
  }, [isLoggedIn, storeClear]);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return {
    items,
    hasHydrated,
    itemCount,
    subtotal,
    addItem,
    removeItem,
    increaseQuantity,
    decreaseQuantity,
    clearCart,
  };
}
