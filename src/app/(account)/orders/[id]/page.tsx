import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, MapPin } from "lucide-react";
import { requirePageUser } from "@/lib/helpers";
import { formatCurrency, formatDate } from "@/lib/order-status";
import { getOrderByIdForActor } from "@/lib/services/order.service";
import { OrderStatusBadge } from "@/components/store/StoreShell";
import { OrderTimeline } from "@/components/orders/OrderTimeline";
import { OrderStatusActions } from "@/components/account/AccountClient";

export const metadata: Metadata = {
  title: "Order Details",
};

export default async function OrderDetailsPage({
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Orders
        </Link>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              Order {order.orderNumber}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Placed on {formatDate(order.createdAt)} • Payment: Cash on Delivery
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Order Total
            </p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {formatCurrency(order.total)}
            </p>
          </div>
        </div>

        <OrderStatusActions
          orderId={order._id}
          currentStatus={order.status}
          role="USER"
          deliveredAt={order.deliveredAt}
        />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="md:col-span-7 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Items
            </h2>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
              {order.items.map((item, idx) => (
                <li
                  key={`${item.product}-${idx}`}
                  className="flex items-center justify-between gap-3 p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-800">
                      <Image
                        src={item.image || "/images/logo.svg"}
                        alt={item.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/products/${item.product}`}
                        className="text-sm font-semibold text-slate-900 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400 block truncate"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.variant} × {item.quantity} ({formatCurrency(item.price)} each)
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100 shrink-0">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-5 space-y-5">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-2 dark:border-slate-800 dark:bg-slate-800/60">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                Shipping Address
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

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-2 text-sm dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Shipping Fee</span>
                <span>
                  {order.shippingFee === 0
                    ? "FREE"
                    : formatCurrency(order.shippingFee)}
                </span>
              </div>
              <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between font-extrabold text-slate-900 dark:text-slate-100">
                <span>Total</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800 pt-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Status Timeline
          </h2>
          <OrderTimeline history={order.statusHistory} />
        </div>
      </div>
    </div>
  );
}
