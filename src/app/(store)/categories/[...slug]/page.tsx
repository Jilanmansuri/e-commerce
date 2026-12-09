import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  getCachedProducts,
  getStaticCategorySlugs,
} from "@/lib/services/product.service";
import { ProductCard } from "@/components/store/ProductCard";

export async function generateStaticParams() {
  const slugs = await getStaticCategorySlugs();
  if (slugs.length === 0) {
    return [{ slug: ["electronics"] }];
  }
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const label = slug.map((s) => decodeURIComponent(s)).join(" / ");
  return {
    title: label.charAt(0).toUpperCase() + label.slice(1),
  };
}

async function CategoryProductsContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<{ page?: string; sort?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const [rawCategory, rawSubCategory] = slug;
  const category = rawCategory ? decodeURIComponent(rawCategory) : undefined;
  const subCategory = rawSubCategory
    ? decodeURIComponent(rawSubCategory)
    : undefined;
  const currentPage = Math.max(1, Number(sp.page) || 1);

  const result = await getCachedProducts({
    category,
    subCategory,
    sort: sp.sort || "newest",
    page: currentPage,
    limit: 12,
  });

  const basePath = `/categories/${slug.join("/")}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2"
          >
            <Link href="/categories" className="hover:text-indigo-600 dark:hover:text-indigo-400">
              Categories
            </Link>
            {category && (
              <>
                <span>/</span>
                <Link
                  href={`/categories/${category}`}
                  className="capitalize hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  {category}
                </Link>
              </>
            )}
            {subCategory && (
              <>
                <span>/</span>
                <span className="capitalize font-medium text-slate-800 dark:text-slate-200">
                  {subCategory}
                </span>
              </>
            )}
          </nav>
          <h1 className="text-3xl font-extrabold capitalize text-slate-900 dark:text-slate-100">
            {subCategory ? `${category} — ${subCategory}` : category}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {result.total} {result.total === 1 ? "product" : "products"} found
          </p>
        </div>

        <Link
          href={
            subCategory
              ? `/products?category=${category}&subCategory=${subCategory}`
              : `/products?category=${category}`
          }
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Open with Sidebar Filters →
        </Link>
      </div>

      {result.products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3 dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
            No products found in this category yet.
          </p>
          <Link
            href="/products"
            className="inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Browse All Products
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {result.products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>

          {result.totalPages > 1 && (
            <div className="flex justify-center gap-2 pt-4">
              {Array.from({ length: result.totalPages }, (_, i) => i + 1).map(
                (p) => (
                  <Link
                    key={p}
                    href={`${basePath}?page=${p}`}
                    className={`rounded-lg px-3.5 py-2 text-sm font-semibold ${
                      p === currentPage
                        ? "bg-indigo-600 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    }`}
                  >
                    {p}
                  </Link>
                )
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function CategorySlugPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<{ page?: string; sort?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10">
          <div className="h-96 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />
        </div>
      }
    >
      <CategoryProductsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
