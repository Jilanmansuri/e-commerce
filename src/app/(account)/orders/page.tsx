import Link from "next/link";
import type { Metadata } from "next";
import { Package } from "lucide-react";
import { requirePageUser } from "@/lib/helpers";
import { formatCurrency, formatDate } from "@/lib/order-status";
import { getUserOrders } from "@/lib/services/order.service";
import { OrderStatusBadge } from "@/components/store/StoreShell";

export const metadata: Metadata = {
  title: "My Orders",
};

const FILTERS = [
  { key: "ALL", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
  { key: "RETURNS", label: "Returns" },
] as const;

export default async function MyOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const [user, sp] = await Promise.all([
    requirePageUser("/orders"),
    searchParams,
  ]);
  const rawFilter = (sp.filter || "ALL").toUpperCase();
  const activeFilter = (
    ["ALL", "ACTIVE", "DELIVERED", "CANCELLED", "RETURNS"].includes(rawFilter)
      ? rawFilter
      : "ALL"
  ) as "ALL" | "ACTIVE" | "DELIVERED" | "CANCELLED" | "RETURNS";

  const orders = await getUserOrders(user.id, activeFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
            My Orders
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track deliveries, cancel pending orders, or request returns.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const isCurrent = f.key === activeFilter;
          return (
            <Link
              key={f.key}
              href={f.key === "ALL" ? "/orders" : `/orders?filter=${f.key}`}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                isCurrent
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </div>

      {orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3 dark:border-slate-700 dark:bg-slate-900">
          <Package className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="text-base font-bold text-slate-800 dark:text-slate-200">
            No orders found
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {activeFilter === "ALL"
              ? "You haven't placed any orders yet."
              : `No orders in the ${activeFilter.toLowerCase()} filter.`}
          </p>
          <Link
            href="/products"
            className="inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const totalItems = order.items.reduce(
              (sum, i) => sum + i.quantity,
              0
            );
            return (
              <Link
                key={order._id}
                href={`/orders/${order._id}`}
                className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-indigo-300 transition-all dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Placed on {formatDate(order.createdAt)} • {totalItems}{" "}
                      {totalItems === 1 ? "item" : "items"}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <OrderStatusBadge status={order.status} />
                    <span className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
