"use client";

import { Suspense, useEffect, useRef, type ReactNode } from "react";
import { SessionProvider, useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { Toaster } from "sonner";
import { useCartStore } from "@/lib/stores/cart.store";

function CartSyncManager() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const syncingRef = useRef(false);

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      const cartState = useCartStore.getState();
      if (cartState.syncedUserId !== null) {
        cartState.clearCart();
        cartState.setSyncedUserId(null);
      }
      return;
    }

    if (status === "authenticated" && session?.user?.id) {
      const userId = session.user.id;
      const cartState = useCartStore.getState();

      if (!cartState.hasHydrated || syncingRef.current) return;
      if (cartState.syncedUserId === userId) return;

      syncingRef.current = true;
      (async () => {
        try {
          const guestItems =
            cartState.syncedUserId === null ? cartState.items : [];
          const res = await fetch("/api/cart", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mergeItems: guestItems.map((i) => ({
                productId: i.productId,
                variant: i.variant,
                quantity: i.quantity,
              })),
            }),
          });
          if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json.data)) {
              useCartStore.getState().setItems(json.data);
              useCartStore.getState().setSyncedUserId(userId);
            }
          }
          if (pathname === "/checkout" || pathname === "/cart") {
            router.refresh();
          }
        } catch (err) {
          console.error("Cart sync failed:", err);
        } finally {
          syncingRef.current = false;
        }
      })();
    }
  }, [status, session?.user?.id, pathname, router]);

  return null;
}

export function ClearCartOnMount() {
  useEffect(() => {
    useCartStore.getState().clearCart();
  }, []);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <Suspense fallback={null}>
        <CartSyncManager />
      </Suspense>
      <Toaster position="top-right" richColors closeButton />
      {children}
    </SessionProvider>
  );
}
