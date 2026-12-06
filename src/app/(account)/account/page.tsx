import Link from "next/link";
import type { Metadata } from "next";
import { Heart, Package, ShieldCheck, User } from "lucide-react";
import { requirePageUser } from "@/lib/helpers";
import { getUserOrders } from "@/lib/services/order.service";

export const metadata: Metadata = {
  title: "My Account",
};

export default async function AccountProfilePage() {
  const user = await requirePageUser("/account");
  const orders = await getUserOrders(user.id, "ALL");

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-xl font-extrabold text-indigo-700">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {user.name}
            </h1>
            <p className="text-sm text-slate-500">{user.email}</p>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              <User className="h-3 w-3" />
              {user.role}
            </span>
          </div>
        </div>

        {user.role === "ADMIN" && (
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <ShieldCheck className="h-4 w-4 text-indigo-400" />
            Open Admin Panel
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/orders"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-indigo-300 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-500">
              Total Orders
            </span>
            <Package className="h-5 w-5 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {orders.length}
          </p>
          <p className="mt-1 text-xs font-medium text-indigo-600">
            View & track orders →
          </p>
        </Link>

        <Link
          href="/wishlist"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-indigo-300 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-500">
              Wishlist
            </span>
            <Heart className="h-5 w-5 text-rose-500" />
          </div>
          <p className="mt-2 text-base font-bold text-slate-900">
            Saved Products
          </p>
          <p className="mt-1 text-xs font-medium text-indigo-600">
            Open your saved items →
          </p>
        </Link>
      </div>
    </div>
  );
}
