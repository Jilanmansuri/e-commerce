import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";
import { ORDER_STATUS_META } from "@/lib/order-status";
import {
  NavbarCartBadge,
  NavbarLinks,
  NavbarMobileControls,
  NavbarUserMenu,
  ThemeToggle,
} from "@/components/store/NavbarClient";
import type { OrderStatus } from "@/types";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status] ?? {
    label: status,
    badgeClass:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}

export function StarRating({
  rating,
  count,
  size = "sm",
}: {
  rating: number;
  count?: number;
  size?: "sm" | "md";
}) {
  const iconSize = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  const rounded = Math.round(rating);

  return (
    <div className="inline-flex items-center gap-1.5">
      <div
        className="flex items-center gap-0.5"
        aria-label={`Rated ${rating} out of 5`}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${iconSize} ${
              star <= rounded
                ? "fill-amber-400 text-amber-400"
                : "fill-slate-200 text-slate-200 dark:fill-slate-700 dark:text-slate-700"
            }`}
          />
        ))}
      </div>
      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
        {rating > 0 ? rating.toFixed(1) : "New"}
        {typeof count === "number" ? ` (${count})` : ""}
      </span>
    </div>
  );
}

export function Navbar() {
  const storeName = process.env.NEXT_PUBLIC_STORE_NAME || "NovaCart";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 relative">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <Image
              src="/images/logo.svg"
              alt={storeName}
              width={164}
              height={34}
              priority
              className="h-8.5 w-auto dark:hidden"
            />
            <Image
              src="/images/logo-dark.svg"
              alt={storeName}
              width={164}
              height={34}
              priority
              className="hidden h-8.5 w-auto dark:block"
            />
          </Link>

          <Suspense fallback={<div className="hidden md:flex h-8 w-64" />}>
            <NavbarLinks />
          </Suspense>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <Suspense fallback={null}>
            <NavbarMobileControls />
          </Suspense>
          <ThemeToggle />
          <NavbarCartBadge />
          <NavbarUserMenu />
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <Image
              src="/images/logo.svg"
              alt="NovaCart"
              width={154}
              height={32}
              className="h-8 w-auto dark:hidden"
            />
            <Image
              src="/images/logo-dark.svg"
              alt="NovaCart"
              width={154}
              height={32}
              className="hidden h-8 w-auto dark:block"
            />
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Modern curated e-commerce storefront powered by Next.js App Router,
              MongoDB, and Cash on Delivery checkout.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Shop
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  href="/products"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/categories/electronics"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Electronics
                </Link>
              </li>
              <li>
                <Link
                  href="/categories/fashion"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Fashion
                </Link>
              </li>
              <li>
                <Link
                  href="/categories/home"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Home &amp; Living
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Account
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  href="/orders"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  My Orders
                </Link>
              </li>
              <li>
                <Link
                  href="/wishlist"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Wishlist
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link
                  href="/account"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Profile
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Company
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  href="/about"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Contact Support
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  Terms &amp; Returns Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-100 dark:border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>© 2026 NovaCart Store. Built with Next.js App Router.</p>
          <p>Cash on Delivery • 7-Day Easy Returns</p>
        </div>
      </div>
    </footer>
  );
}
