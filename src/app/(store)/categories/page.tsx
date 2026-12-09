import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { getCachedHomeCatalog } from "@/lib/services/product.service";

export const metadata: Metadata = {
  title: "Categories",
  description: "Explore all product categories and subcategories on NovaCart.",
};

export default async function CategoriesPage() {
  const { categories } = await getCachedHomeCatalog();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
          All Categories
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Choose a department or jump straight into a sub-category.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {categories.map((cat) => (
          <div
            key={cat.name}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col sm:flex-row dark:border-slate-800 dark:bg-slate-900"
          >
            <Link
              href={`/categories/${cat.name}`}
              className="relative h-44 sm:h-auto sm:w-44 shrink-0 bg-slate-50 dark:bg-slate-800"
            >
              <Image
                src={cat.image}
                alt={cat.name}
                fill
                sizes="(max-width: 640px) 100vw, 176px"
                className="object-cover"
              />
            </Link>
            <div className="flex-1 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <Link
                  href={`/categories/${cat.name}`}
                  className="text-xl font-bold capitalize text-slate-900 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400 inline-flex items-center gap-2"
                >
                  {cat.name}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {cat.count} products
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {cat.subCategories.map((sub) => (
                  <Link
                    key={sub}
                    href={`/categories/${cat.name}/${sub}`}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-sm font-medium capitalize text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300 transition-colors"
                  >
                    {sub}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
