"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Minus, Plus, ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/hooks/use-cart";
import {
  calculateShippingFee,
  formatCurrency,
  FREE_SHIPPING_THRESHOLD,
} from "@/lib/order-status";

export default function CartPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const {
    items,
    hasHydrated,
    subtotal,
    increaseQuantity,
    decreaseQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const shippingFee = calculateShippingFee(subtotal);
  const total = subtotal + shippingFee;

  const handleCheckout = () => {
    if (!session?.user) {
      router.push("/login?callbackUrl=/checkout");
    } else {
      router.push("/checkout");
    }
  };

  if (!hasHydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-72 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
            Shopping Cart
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {items.length === 0
              ? "Your cart is currently empty."
              : `You have ${items.reduce((s, i) => s + i.quantity, 0)} item(s) ready for checkout.`}
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={async () => {
              await clearCart();
              toast.success("Cart cleared");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-400 dark:hover:bg-rose-950 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            Clear Cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center space-y-4 dark:border-slate-700 dark:bg-slate-900">
          <ShoppingBag className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Your cart is empty
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Browse our catalog and add items to your cart. Guest items are saved
            locally and automatically merge when you sign in.
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Explore Products
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={`${item.productId}-${item.variant}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center gap-4">
                  <Link
                    href={`/products/${item.productId}`}
                    className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-800"
                  >
                    <Image
                      src={item.image || "/images/logo.svg"}
                      alt={item.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </Link>
                  <div className="space-y-1">
                    <Link
                      href={`/products/${item.productId}`}
                      className="text-base font-bold text-slate-900 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Variant:{" "}
                      <span className="text-slate-700 dark:text-slate-300">
                        {item.variant}
                      </span>
                    </p>
                    <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(item.price)} each
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5">
                  <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() =>
                        decreaseQuantity(item.productId, item.variant)
                      }
                      disabled={item.quantity <= 1}
                      aria-label={`Decrease quantity of ${item.name}`}
                      className="p-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-9 text-center text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        increaseQuantity(item.productId, item.variant)
                      }
                      disabled={item.quantity >= item.stock}
                      aria-label={`Increase quantity of ${item.name}`}
                      className="p-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="text-right min-w-[90px]">
                    <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {formatCurrency(item.price * item.quantity)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      await removeItem(item.productId, item.variant);
                      toast.success("Item removed from cart");
                    }}
                    aria-label={`Remove ${item.name}`}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5 sticky top-24 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Order Summary
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Shipping Fee</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {shippingFee === 0 ? (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        FREE
                      </span>
                    ) : (
                      formatCurrency(shippingFee)
                    )}
                  </span>
                </div>
                {subtotal > 0 && subtotal < FREE_SHIPPING_THRESHOLD && (
                  <p className="text-xs text-indigo-600 bg-indigo-50 rounded-lg px-3 py-2 dark:text-indigo-300 dark:bg-indigo-950/60">
                    Add {formatCurrency(FREE_SHIPPING_THRESHOLD - subtotal)} more
                    for FREE shipping!
                  </p>
                )}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex justify-between text-base font-extrabold text-slate-900 dark:text-slate-100">
                  <span>Total</span>
                  <span>{formatCurrency(total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shadow-xs"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                Payment via Cash on Delivery (COD)
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
