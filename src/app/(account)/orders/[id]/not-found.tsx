import Link from "next/link";
import { PackageX } from "lucide-react";

export default function OrderNotFound() {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center space-y-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <PackageX className="mx-auto h-12 w-12 text-slate-400" />
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
        Order Not Found
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
        We couldn&apos;t find this order, or you do not have permission to view
        it.
      </p>
      <Link
        href="/orders"
        className="inline-block rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
      >
        Back to My Orders
      </Link>
    </div>
  );
}
