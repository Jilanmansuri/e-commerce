import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Sparkles, Truck } from "lucide-react";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about NovaCart's mission, curated catalog, and customer-first returns.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" />
          Our Story
        </span>
        <h1 className="text-4xl font-extrabold text-slate-900 dark:text-slate-100">
          Built for Fast, Transparent Online Shopping
        </h1>
        <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
          NovaCart brings together modern electronics, everyday apparel, and
          workspace essentials in one streamlined storefront. Every product
          undergoes quality curation, and every order is backed by Cash on
          Delivery and transparent order tracking from confirmation to return.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2 dark:border-slate-800 dark:bg-slate-900">
          <Truck className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Reliable COD Fulfillment
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Track your order step-by-step from Pending to Confirmed, Shipped,
            and Delivered with live status history.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2 dark:border-slate-800 dark:bg-slate-900">
          <ShieldCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Verified Buyer Reviews
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Only customers who actually received a product can post reviews,
            keeping product ratings authentic and trustworthy.
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-slate-900 p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 dark:border dark:border-slate-800">
        <div>
          <h2 className="text-xl font-bold">Ready to explore?</h2>
          <p className="text-sm text-slate-300 mt-1">
            Check out our latest electronics, fashion, and home arrivals.
          </p>
        </div>
        <Link
          href="/products"
          className="rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-400 text-center"
        >
          Browse Catalog
        </Link>
      </div>
    </div>
  );
}
