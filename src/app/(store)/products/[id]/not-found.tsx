import Link from "next/link";
import { PackageSearch } from "lucide-react";

export default function ProductNotFound() {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center space-y-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <PackageSearch className="mx-auto h-12 w-12 text-slate-400" />
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
        Product Not Found
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
        The product you are looking for may have been removed or is currently
        unavailable.
      </p>
      <div className="pt-2">
        <Link
          href="/products"
          className="inline-block rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Browse All Products
        </Link>
      </div>
    </div>
  );
}
