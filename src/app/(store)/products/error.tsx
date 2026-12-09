"use client";

import { AlertTriangle } from "lucide-react";

export default function ProductsError({
  error,
  retry,
  reset,
}: {
  error: Error & { digest?: string };
  retry?: () => void;
  reset?: () => void;
}) {
  const handleRetry = () => {
    if (retry) retry();
    else if (reset) reset();
  };

  return (
    <div className="rounded-2xl border border-rose-200 bg-white p-10 text-center space-y-4 dark:border-rose-900 dark:bg-slate-900">
      <AlertTriangle className="mx-auto h-10 w-10 text-rose-500" />
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
        Unable to load products
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
        {error?.message || "Something went wrong while fetching the product catalog."}
      </p>
      <button
        type="button"
        onClick={handleRetry}
        className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
      >
        Try again
      </button>
    </div>
  );
}
