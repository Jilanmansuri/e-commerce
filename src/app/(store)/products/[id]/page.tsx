import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import {
  getCachedProductById,
  getCachedRelatedProducts,
  getStaticProductIds,
} from "@/lib/services/product.service";
import { formatCurrency } from "@/lib/order-status";
import { StarRating } from "@/components/store/StoreShell";
import { BackButton, ProductActions } from "@/components/store/StoreClient";
import { ProductCard } from "@/components/store/ProductCard";
import { ReviewsSection } from "@/components/store/ReviewsSection";

async function RelatedProducts({
  productId,
  category,
}: {
  productId: string;
  category: string;
}) {
  const related = await getCachedRelatedProducts(productId, category);
  if (related.length === 0) return null;

  return (
    <section className="space-y-5" aria-labelledby="related-heading">
      <h2 id="related-heading" className="text-xl font-bold text-slate-900 dark:text-slate-100">
        Related Products
      </h2>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((product) => (
          <ProductCard key={product._id} product={product} />
        ))}
      </div>
    </section>
  );
}

export async function generateStaticParams() {
  const ids = await getStaticProductIds();
  if (ids.length === 0) {
    return [{ id: "placeholder" }];
  }
  return ids.map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getCachedProductById(id);
  if (!product) {
    return { title: "Product Not Found" };
  }
  return {
    title: product.name,
    description: product.description.slice(0, 155),
  };
}

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getCachedProductById(id);

  if (!product) {
    notFound();
  }

  const inStock = product.stock > 0;
  const mainImage = product.images[0] || "/images/logo.svg";

  return (
    <div className="space-y-12">
      <div className="flex items-center justify-between gap-4">
        <BackButton label="Back" />
        <nav
          aria-label="Breadcrumb"
          className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5"
        >
          <Link href="/products" className="hover:text-indigo-600 dark:hover:text-indigo-400">
            Products
          </Link>
          <span>/</span>
          <Link
            href={`/categories/${product.category}`}
            className="capitalize hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            {product.category}
          </Link>
          <span>/</span>
          <Link
            href={`/categories/${product.category}/${product.subCategory}`}
            className="capitalize hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            {product.subCategory}
          </Link>
        </nav>
      </div>

      <div className="grid grid-cols-1 gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs md:grid-cols-12 md:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="md:col-span-5 space-y-3">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-800">
            <Image
              src={mainImage}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 40vw"
              className="object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {product.images.slice(1, 5).map((img, i) => (
                <div
                  key={`${img}-${i}`}
                  className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800"
                >
                  <Image
                    src={img}
                    alt={`${product.name} preview ${i + 2}`}
                    fill
                    sizes="100px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="md:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {product.brand}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                  inStock
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                }`}
              >
                {inStock ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    In Stock ({product.stock} available)
                  </>
                ) : (
                  "Out of Stock"
                )}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
              {product.name}
            </h1>

            <StarRating
              rating={product.rating}
              count={product.numReviews}
              size="md"
            />

            <div className="pt-1">
              <p className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                {formatCurrency(product.price)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Inclusive of all taxes • Cash on Delivery available
              </p>
            </div>

            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-4">
              {product.description}
            </p>

            <div className="pt-2">
              <ProductActions product={product} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 dark:border-slate-800 pt-5 sm:grid-cols-3 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Free delivery over ₹999</span>
            </div>
            <div className="flex items-center gap-2">
              <PackageCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Cash on Delivery</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>7-Day Easy Return</span>
            </div>
          </div>
        </div>
      </div>

      {/* Suspense boundary 1: Customer Reviews */}
      <Suspense
        fallback={
          <div className="h-48 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 animate-pulse" />
        }
      >
        <ReviewsSection productId={product._id} />
      </Suspense>

      {/* Suspense boundary 2: Related Products */}
      <Suspense
        fallback={
          <div className="h-64 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 animate-pulse" />
        }
      >
        <RelatedProducts
          productId={product._id}
          category={product.category}
        />
      </Suspense>
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="h-96 rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 animate-pulse" />
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
