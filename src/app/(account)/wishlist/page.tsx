import type { Metadata } from "next";
import { requirePageUser } from "@/lib/helpers";
import { listProducts } from "@/lib/services/product.service";
import { WishlistGridClient } from "@/components/store/StoreClient";

export const metadata: Metadata = {
  title: "Wishlist",
};

export default async function WishlistPage() {
  await requirePageUser("/wishlist");
  const { products } = await listProducts({ limit: 48 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
          My Wishlist
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Saved products stored in your browser.
        </p>
      </div>

      <WishlistGridClient allProducts={products} />
    </div>
  );
}
