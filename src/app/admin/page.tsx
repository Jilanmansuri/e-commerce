import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import {
  AlertTriangle,
  Banknote,
  Calendar,
  Package,
  Plus,
  TrendingUp,
  Users,
} from "lucide-react";
import { getAdminDashboardStats } from "@/lib/services/stats.service";
import { formatCurrency, formatDate } from "@/lib/order-status";
import { OrderStatusBadge } from "@/components/store/StoreShell";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

async function AdminDashboardContent() {
  await connection();
  const stats = await getAdminDashboardStats();
  const maxChart = Math.max(
    1,
    ...stats.last7DaysChart.map((d) => Math.abs(d.amount))
  );

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Order Overview
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Orders
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {stats.orders.total}
            </p>
          </div>
          <Link
            href="/admin/orders?status=PENDING"
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-xs hover:border-amber-300 dark:border-amber-900/60 dark:bg-amber-950/40"
          >
            <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
              Pending
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-900 dark:text-amber-200">
              {stats.orders.pending}
            </p>
          </Link>
          <Link
            href="/admin/orders?status=CONFIRMED"
            className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 shadow-xs hover:border-blue-300 dark:border-blue-900/60 dark:bg-blue-950/40"
          >
            <p className="text-xs font-semibold text-blue-800 dark:text-blue-300">
              In Progress
            </p>
            <p className="mt-1 text-2xl font-extrabold text-blue-900 dark:text-blue-200">
              {stats.orders.inProgress}
            </p>
          </Link>
          <Link
            href="/admin/orders?status=DELIVERED"
            className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-xs hover:border-emerald-300 dark:border-emerald-900/60 dark:bg-emerald-950/40"
          >
            <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              Delivered
            </p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-900 dark:text-emerald-200">
              {stats.orders.delivered}
            </p>
          </Link>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Cancelled / Rejected
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {stats.orders.cancelledOrRejected}
            </p>
          </div>
          <Link
            href="/admin/orders?status=RETURN_REQUESTED"
            className="rounded-2xl border border-orange-200 bg-orange-50/70 p-4 shadow-xs hover:border-orange-300 dark:border-orange-900/60 dark:bg-orange-950/40"
          >
            <p className="text-xs font-semibold text-orange-800 dark:text-orange-300">
              Return Requests
            </p>
            <p className="mt-1 text-2xl font-extrabold text-orange-900 dark:text-orange-200">
              {stats.orders.returnRequests}
            </p>
          </Link>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Revenue Ledger (Delivered Sales − Approved Refunds)
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Total Net Revenue: <strong>{formatCurrency(stats.revenue.total)}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Today&apos;s Revenue
              </span>
              <Banknote className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {formatCurrency(stats.revenue.today)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Yesterday&apos;s Revenue
              </span>
              <Calendar className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {formatCurrency(stats.revenue.yesterday)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                This Week&apos;s Revenue
              </span>
              <TrendingUp className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {formatCurrency(stats.revenue.thisWeek)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Last Week&apos;s Revenue
              </span>
              <TrendingUp className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {formatCurrency(stats.revenue.lastWeek)}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Last 7 Days Net Revenue
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              This month: {formatCurrency(stats.revenue.thisMonth)}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
            {stats.last7DaysChart.map((day) => {
              const heightPct = Math.max(
                6,
                Math.round((Math.max(0, day.amount) / maxChart) * 100)
              );
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center gap-2 h-full justify-end"
                >
                  <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    {day.amount !== 0 ? formatCurrency(day.amount) : "₹0"}
                  </span>
                  <div className="w-full max-w-[38px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-lg transition-all ${
                        day.amount < 0 ? "bg-rose-400" : "bg-indigo-500"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex items-center justify-between dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Active Products
              </p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                {stats.catalog.totalProducts}
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Package className="h-6 w-6" />
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex items-center justify-between dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Registered Customers
              </p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                {stats.catalog.totalCustomers}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Users className="h-6 w-6" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Recent Orders
            </h2>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Manage all orders →
            </Link>
          </div>
          {stats.recentOrders.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No orders yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-xs uppercase text-slate-400">
                    <th className="py-2 pr-3">Order</th>
                    <th className="py-2 pr-3">Customer</th>
                    <th className="py-2 pr-3">Total</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stats.recentOrders.map((order) => {
                    const customerName =
                      typeof order.user === "object"
                        ? order.user.name
                        : "Customer";
                    return (
                      <tr key={order._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-2.5 pr-3 font-semibold">
                          <Link
                            href={`/admin/orders/${order._id}`}
                            className="text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            {order.orderNumber}
                          </Link>
                          <p className="text-[11px] text-slate-400 font-normal">
                            {formatDate(order.createdAt)}
                          </p>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-300">
                          {customerName}
                        </td>
                        <td className="py-2.5 pr-3 font-bold text-slate-900 dark:text-slate-100">
                          {formatCurrency(order.total)}
                        </td>
                        <td className="py-2.5">
                          <OrderStatusBadge status={order.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Low-Stock Products (≤ 5)
            </h2>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Inventory →
            </Link>
          </div>
          {stats.catalog.lowStockProducts.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              All products are well stocked.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {stats.catalog.lowStockProducts.map((prod) => (
                <li
                  key={prod._id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <Link
                    href={`/admin/products/${prod._id}/edit`}
                    className="font-medium text-slate-800 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-400 truncate"
                  >
                    {prod.name}
                  </Link>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold shrink-0 ${
                      prod.stock === 0
                        ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    }`}
                  >
                    {prod.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            Dashboard Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time order pipeline, revenue ledger, and inventory alerts.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-28 rounded-2xl bg-white dark:bg-slate-900 animate-pulse"
                />
              ))}
            </div>
            <div className="h-64 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />
          </div>
        }
      >
        <AdminDashboardContent />
      </Suspense>
    </div>
  );
}
