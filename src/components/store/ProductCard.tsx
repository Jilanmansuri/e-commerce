import Link from "next/link";
import Image from "next/image";
import { formatCurrency } from "@/lib/order-status";
import { StarRating } from "@/components/store/StoreShell";
import { WishlistButton } from "@/components/store/StoreClient";
import type { ProductDTO } from "@/types";

export function ProductCard({ product }: { product: ProductDTO }) {
  const inStock = product.stock > 0;
  const lowStock = inStock && product.stock <= 5;
  const imageSrc = product.images[0] || "/images/logo.svg";

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="absolute right-3 top-3 z-10">
        <WishlistButton productId={product._id} productName={product.name} />
      </div>

      <Link
        href={`/products/${product._id}`}
        prefetch={true}
        className="relative aspect-square w-full overflow-hidden bg-slate-50 dark:bg-slate-800"
      >
        <Image
          src={imageSrc}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {!inStock && (
          <span className="absolute left-3 top-3 rounded-full bg-slate-900/85 px-2.5 py-1 text-[11px] font-semibold text-white">
            Out of Stock
          </span>
        )}
        {lowStock && (
          <span className="absolute left-3 top-3 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-white">
            Only {product.stock} left
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
            {product.brand}
          </span>
          <span className="capitalize">{product.subCategory}</span>
        </div>

        <Link
          href={`/products/${product._id}`}
          prefetch={true}
          className="mt-1.5 line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-400 transition-colors"
        >
          {product.name}
        </Link>

        <div className="mt-2">
          <StarRating rating={product.rating} count={product.numReviews} />
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between">
          <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {formatCurrency(product.price)}
          </span>
          <Link
            href={`/products/${product._id}`}
            prefetch={true}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors"
          >
            View
          </Link>
        </div>
      </div>
    </article>
  );
}
