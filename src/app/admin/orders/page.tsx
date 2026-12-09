import Link from "next/link";
import type { Metadata } from "next";
import { Search } from "lucide-react";
import { requireAdminPage } from "@/lib/helpers";
import { formatCurrency, formatDate } from "@/lib/order-status";
import { getAdminOrders } from "@/lib/services/order.service";
import { OrderStatusBadge } from "@/components/store/StoreShell";

export const metadata: Metadata = {
  title: "Admin Orders",
};

const STATUS_TABS = [
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "RETURN_REQUESTED", label: "Return Requested" },
  { value: "RETURNED", label: "Returned" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All" },
];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; search?: string; page?: string }>;
}) {
  await requireAdminPage();
  const sp = await searchParams;
  // Opens on Pending orders by default per G3
  const activeStatus = (sp.status || "PENDING").toUpperCase();
  const search = sp.search || "";
  const page = Math.max(1, Number(sp.page) || 1);

  const result = await getAdminOrders({
    status: activeStatus,
    search,
    page,
    limit: 12,
  });

  const buildHref = (next: { status?: string; page?: number }) => {
    const params = new URLSearchParams();
    params.set("status", next.status ?? activeStatus);
    if (search) params.set("search", search);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    return `/admin/orders?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            Order Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Review orders and advance statuses through the state machine.
          </p>
        </div>

        <form method="GET" action="/admin/orders" className="flex gap-2">
          <input type="hidden" name="status" value={activeStatus} />
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Order # or customer email..."
              aria-label="Search orders"
              className="rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none w-64 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            Search
          </button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const isCurrent = tab.value === activeStatus;
          return (
            <Link
              key={tab.value}
              href={buildHref({ status: tab.value, page: 1 })}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                isCurrent
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        {result.orders.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No orders found for status <strong>{activeStatus}</strong>.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 dark:bg-slate-800/60 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {result.orders.map((order) => {
                  const customer =
                    typeof order.user === "object"
                      ? order.user
                      : { name: "Customer", email: "" };
                  const itemCount = order.items.reduce(
                    (s, i) => s + i.quantity,
                    0
                  );
                  return (
                    <tr key={order._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                        {order.orderNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {customer.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {customer.email}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                        {itemCount}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/orders/${order._id}`}
                          className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {result.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: result.totalPages }, (_, i) => i + 1).map(
            (p) => (
              <Link
                key={p}
                href={buildHref({ page: p })}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
                  p === result.page
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                }`}
              >
                {p}
              </Link>
            )
          )}
        </div>
      )}
    </div>
  );
}
