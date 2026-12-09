"use client";

import {
  Suspense,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { SessionProvider, useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { Toaster } from "sonner";
import { useCartStore } from "@/lib/stores/cart.store";

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const THEME_STORAGE_KEY = "novacart-theme";
const THEME_EVENT = "novacart-theme-change";

function getSystemDark(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function getStoredTheme(): ThemeMode {
  if (typeof window === "undefined") return "system";
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (val === "light" || val === "dark" || val === "system") return val;
  } catch {
    // ignore storage errors
  }
  return "system";
}

function getResolvedThemeSnapshot(): ResolvedTheme {
  const mode = getStoredTheme();
  if (mode === "dark") return "dark";
  if (mode === "light") return "light";
  return getSystemDark() ? "dark" : "light";
}

function applyThemeToDocument(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const isDark = mode === "dark" || (mode === "system" && getSystemDark());
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
}

export function setThemeMode(mode: ThemeMode) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
  applyThemeToDocument(mode);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(THEME_EVENT));
  }
}

function subscribeTheme(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const handleMedia = () => {
    if (getStoredTheme() === "system") {
      applyThemeToDocument("system");
    }
    onStoreChange();
  };
  const handleStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY || e.key === null) {
      applyThemeToDocument(getStoredTheme());
      onStoreChange();
    }
  };
  window.addEventListener(THEME_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);
  media.addEventListener("change", handleMedia);
  return () => {
    window.removeEventListener(THEME_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
    media.removeEventListener("change", handleMedia);
  };
}

export function useTheme(): {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  mounted: boolean;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
} {
  const theme = useSyncExternalStore<ThemeMode>(
    subscribeTheme,
    getStoredTheme,
    () => "system"
  );
  const resolvedTheme = useSyncExternalStore<ResolvedTheme>(
    subscribeTheme,
    getResolvedThemeSnapshot,
    () => "light"
  );
  const mounted = useSyncExternalStore(
    subscribeTheme,
    () => true,
    () => false
  );

  const toggleTheme = () => {
    setThemeMode(resolvedTheme === "dark" ? "light" : "dark");
  };

  return {
    theme,
    resolvedTheme,
    mounted,
    setTheme: setThemeMode,
    toggleTheme,
  };
}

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
  const { resolvedTheme } = useTheme();

  return (
    <SessionProvider>
      <Suspense fallback={null}>
        <CartSyncManager />
      </Suspense>
      <Toaster
        theme={resolvedTheme}
        position="top-right"
        richColors
        closeButton
      />
      {children}
    </SessionProvider>
  );
}
