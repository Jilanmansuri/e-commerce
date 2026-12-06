import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { ShoppingBag } from "lucide-react";
import { requirePageUser } from "@/lib/helpers";
import { calculateShippingFee, formatCurrency } from "@/lib/order-status";
import { getUserCart } from "@/lib/services/cart.service";
import { CheckoutForm } from "@/components/account/AccountClient";

export const metadata: Metadata = {
  title: "Checkout",
};

export default async function CheckoutPage() {
  const user = await requirePageUser("/checkout");
  const cartItems = await getUserCart(user.id);

  if (cartItems.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-4">
        <ShoppingBag className="mx-auto h-12 w-12 text-slate-300" />
        <h1 className="text-2xl font-bold text-slate-900">
          Your cart is empty
        </h1>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Add products to your cart before proceeding to checkout.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/products"
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Browse Products
          </Link>
          <Link
            href="/cart"
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Go to Cart
          </Link>
        </div>
      </div>
    );
  }

  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const shippingFee = calculateShippingFee(subtotal);
  const total = subtotal + shippingFee;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Checkout</h1>
        <p className="text-sm text-slate-500 mt-1">
          Totals are verified on the server from live catalog prices.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <CheckoutForm defaultName={user.name} />
        </div>

        <aside className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <h2 className="text-lg font-bold text-slate-900">
              Order Summary ({cartItems.reduce((s, i) => s + i.quantity, 0)}{" "}
              items)
            </h2>

            <ul className="divide-y divide-slate-100">
              {cartItems.map((item) => (
                <li
                  key={`${item.productId}-${item.variant}`}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
                      <Image
                        src={item.image || "/images/logo.svg"}
                        alt={item.name}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.variant} × {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-slate-900 shrink-0">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="border-t border-slate-100 pt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping Fee</span>
                <span className="font-semibold text-slate-900">
                  {shippingFee === 0 ? (
                    <span className="text-emerald-600">FREE</span>
                  ) : (
                    formatCurrency(shippingFee)
                  )}
                </span>
              </div>
              <div className="border-t border-slate-100 pt-2.5 flex justify-between text-base font-extrabold text-slate-900">
                <span>Total (COD)</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
