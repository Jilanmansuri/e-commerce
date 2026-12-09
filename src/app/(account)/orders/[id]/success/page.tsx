import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { requirePageUser } from "@/lib/helpers";
import { formatCurrency } from "@/lib/order-status";
import { getOrderByIdForActor } from "@/lib/services/order.service";
import { OrderStatusBadge } from "@/components/store/StoreShell";
import { ClearCartOnMount } from "@/components/Providers";

export const metadata: Metadata = {
  title: "Order Confirmed",
};

export default async function OrderSuccessPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [user, { id }] = await Promise.all([
    requirePageUser("/orders"),
    params,
  ]);
  const order = await getOrderByIdForActor(id, {
    id: user.id,
    role: user.role,
  });

  if (!order) {
    notFound();
  }

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs space-y-6 dark:border-slate-800 dark:bg-slate-900">
      <ClearCartOnMount />

      <div className="text-center space-y-3 border-b border-slate-100 dark:border-slate-800 pb-6">
        <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
          Order Placed Successfully!
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Order Number:{" "}
          <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
            {order.orderNumber}
          </span>
        </p>
        <div className="flex justify-center">
          <OrderStatusBadge status={order.status} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Items Ordered
          </h2>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
            {order.items.map((item, idx) => (
              <li
                key={`${item.product}-${idx}`}
                className="flex items-center justify-between gap-3 p-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.variant} × {item.quantity}
                  </p>
                </div>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between text-base font-extrabold text-slate-900 dark:text-slate-100 pt-2">
            <span>Total (Cash on Delivery)</span>
            <span>{formatCurrency(order.total)}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5 space-y-2 dark:border-slate-800 dark:bg-slate-800/60">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Delivery Address
          </h2>
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {order.shippingAddress.fullName}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {order.shippingAddress.addressLine}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {order.shippingAddress.city}, {order.shippingAddress.state} —{" "}
            {order.shippingAddress.pincode}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Phone: {order.shippingAddress.phone}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link
          href={`/orders/${order._id}`}
          className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          View Order
        </Link>
        <Link
          href="/products"
          className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
