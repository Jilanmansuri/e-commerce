"use client";

import { useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";

export function MobileFilterShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col lg:block">
      <div className="lg:hidden mb-4">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {open ? (
            <>
              <X className="h-4 w-4" /> Close Filters
            </>
          ) : (
            <>
              <SlidersHorizontal className="h-4 w-4" /> Filters & Categories
            </>
          )}
        </button>
      </div>
      <aside className={`${open ? "block" : "hidden"} lg:block`}>{children}</aside>
    </div>
  );
}

export function ProductPriceAndBrandFilter({
  brands,
  categories,
}: {
  brands: string[];
  categories: Array<{ name: string; count: number; subCategories: string[] }>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentCategory = searchParams.get("category") ?? "";
  const currentSubCategory = searchParams.get("subCategory") ?? "";
  const currentBrand = searchParams.get("brand") ?? "";
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") ?? "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") ?? "");

  const updateParam = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === "") params.delete(k);
      else params.set(k, v);
    }
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `/products?${qs}` : "/products");
  };

  const applyPriceFilter = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam({
      minPrice: minPrice.trim() || null,
      maxPrice: maxPrice.trim() || null,
    });
  };

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
          Filters
        </h2>
        <button
          type="button"
          onClick={() => {
            setMinPrice("");
            setMaxPrice("");
            router.push("/products");
          }}
          className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          Reset all
        </button>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
          Categories
        </h3>
        <ul className="space-y-1.5 text-sm">
          <li>
            <button
              type="button"
              onClick={() => updateParam({ category: null, subCategory: null })}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors ${
                !currentCategory
                  ? "bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/60 dark:text-indigo-300"
                  : "text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              All Categories
            </button>
          </li>
          {categories.map((cat) => {
            const catActive = currentCategory === cat.name;
            return (
              <li key={cat.name} className="space-y-1">
                <button
                  type="button"
                  onClick={() =>
                    updateParam({ category: cat.name, subCategory: null })
                  }
                  className={`flex w-full items-center justify-between px-2.5 py-1.5 rounded-lg capitalize transition-colors ${
                    catActive && !currentSubCategory
                      ? "bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/60 dark:text-indigo-300"
                      : "text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    {cat.count}
                  </span>
                </button>
                {cat.subCategories.length > 0 && (
                  <ul className="pl-3 space-y-0.5 border-l border-slate-100 dark:border-slate-800 ml-2.5">
                    {cat.subCategories.map((sub) => {
                      const subActive = catActive && currentSubCategory === sub;
                      return (
                        <li key={sub}>
                          <button
                            type="button"
                            onClick={() =>
                              updateParam({
                                category: cat.name,
                                subCategory: sub,
                              })
                            }
                            className={`w-full text-left px-2 py-1 rounded-md text-xs capitalize transition-colors ${
                              subActive
                                ? "bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/60 dark:text-indigo-300"
                                : "text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800"
                            }`}
                          >
                            {sub}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
          Brands
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {brands.map((brand) => {
            const active = currentBrand.toLowerCase() === brand.toLowerCase();
            return (
              <button
                key={brand}
                type="button"
                onClick={() => updateParam({ brand: active ? null : brand })}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {brand}
              </button>
            );
          })}
        </div>
      </div>

      <form
        onSubmit={applyPriceFilter}
        className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-3"
      >
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Price Range (INR)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="minPrice" className="sr-only">
              Min Price
            </label>
            <input
              id="minPrice"
              type="number"
              min={0}
              placeholder="Min"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="maxPrice" className="sr-only">
              Max Price
            </label>
            <input
              id="maxPrice"
              type="number"
              min={0}
              placeholder="Max"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>
        <button
          type="submit"
          className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors"
        >
          Apply Price
        </button>
      </form>
    </div>
  );
}

export function ProductSortBar({
  total,
  currentSort,
  currentSearch,
}: {
  total: number;
  currentSort: string;
  currentSearch: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(currentSearch);

  const navigateWithUpdates = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === "") params.delete(k);
      else params.set(k, v);
    }
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `/products?${qs}` : "/products");
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Showing{" "}
        <span className="font-semibold text-slate-900 dark:text-slate-100">
          {total}
        </span>{" "}
        {total === 1 ? "product" : "products"}
      </p>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigateWithUpdates({ search: query.trim() || null });
          }}
          className="relative flex-1 sm:w-60"
        >
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search in results..."
            aria-label="Search products"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-sm text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
          />
        </form>

        <div className="flex items-center gap-2">
          <label
            htmlFor="sort-select"
            className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
          >
            Sort by
          </label>
          <select
            id="sort-select"
            value={currentSort}
            onChange={(e) => navigateWithUpdates({ sort: e.target.value })}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>
    </div>
  );
}
