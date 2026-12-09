import { Suspense, type ReactNode } from "react";
import { getCachedFilterMetadata } from "@/lib/services/product.service";
import {
  MobileFilterShell,
  ProductPriceAndBrandFilter,
} from "@/components/store/ProductFilters";

async function ProductFilterSidebar() {
  const { categories, brands } = await getCachedFilterMetadata();

  return <ProductPriceAndBrandFilter categories={categories} brands={brands} />;
}

export default function ProductsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <MobileFilterShell>
            <Suspense
              fallback={
                <div className="h-96 rounded-2xl border border-slate-200 bg-white animate-pulse" />
              }
            >
              <ProductFilterSidebar />
            </Suspense>
          </MobileFilterShell>
        </div>
        <div className="lg:col-span-9">{children}</div>
      </div>
    </div>
  );
}
