import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getCachedProducts } from "@/lib/services/product.service";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductSortBar } from "@/components/store/ProductFilters";

export const metadata: Metadata = {
  title: "Products",
  description: "Browse all products with search, category, brand, and price filters.",
};

interface ProductsSearchParams {
  search?: string;
  page?: string;
  sort?: string;
  category?: string;
  subCategory?: string;
  brand?: string;
  minPrice?: string;
  maxPrice?: string;
}

async function ProductsGrid({
  searchParams,
}: {
  searchParams: Promise<ProductsSearchParams>;
}) {
  const sp = await searchParams;
  const currentPage = Math.max(1, Number(sp.page) || 1);
  const currentSort = sp.sort || "newest";
  const currentSearch = sp.search || "";

  const result = await getCachedProducts({
    search: sp.search,
    category: sp.category,
    subCategory: sp.subCategory,
    brand: sp.brand,
    minPrice: sp.minPrice ? Number(sp.minPrice) : undefined,
    maxPrice: sp.maxPrice ? Number(sp.maxPrice) : undefined,
    sort: currentSort,
    page: currentPage,
    limit: 9,
  });

  const buildPageHref = (pageNum: number) => {
    const params = new URLSearchParams();
    if (sp.search) params.set("search", sp.search);
    if (sp.sort) params.set("sort", sp.sort);
    if (sp.category) params.set("category", sp.category);
    if (sp.subCategory) params.set("subCategory", sp.subCategory);
    if (sp.brand) params.set("brand", sp.brand);
    if (sp.minPrice) params.set("minPrice", sp.minPrice);
    if (sp.maxPrice) params.set("maxPrice", sp.maxPrice);
    params.set("page", String(pageNum));
    return `/products?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {sp.category ? (
              <span className="capitalize">
                {sp.category}
                {sp.subCategory ? ` / ${sp.subCategory}` : ""}
              </span>
            ) : (
              "All Products"
            )}
          </h1>
          {sp.search && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Search results for &ldquo;{sp.search}&rdquo;
            </p>
          )}
        </div>
      </div>

      <Suspense
        fallback={
          <div className="h-16 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />
        }
      >
        <ProductSortBar
          total={result.total}
          currentSort={currentSort}
          currentSearch={currentSearch}
        />
      </Suspense>

      {result.products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3 dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
            No products match your filters
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Try clearing some filters or searching for a different keyword.
          </p>
          <Link
            href="/products"
            className="inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Reset Filters
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {result.products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>

          {result.totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-center gap-2 pt-4"
            >
              {currentPage > 1 && (
                <Link
                  href={buildPageHref(currentPage - 1)}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Previous
                </Link>
              )}
              {Array.from({ length: result.totalPages }, (_, i) => i + 1).map(
                (pageNum) => (
                  <Link
                    key={pageNum}
                    href={buildPageHref(pageNum)}
                    className={`rounded-lg px-3.5 py-2 text-sm font-semibold ${
                      pageNum === currentPage
                        ? "bg-indigo-600 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    }`}
                  >
                    {pageNum}
                  </Link>
                )
              )}
              {currentPage < result.totalPages && (
                <Link
                  href={buildPageHref(currentPage + 1)}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Next
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}

export default function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<ProductsSearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <div className="h-16 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-80 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 animate-pulse"
              />
            ))}
          </div>
        </div>
      }
    >
      <ProductsGrid searchParams={searchParams} />
    </Suspense>
  );
}
