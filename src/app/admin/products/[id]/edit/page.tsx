import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/helpers";
import { getProductById } from "@/lib/services/product.service";
import { updateProductAction } from "@/actions";
import { AdminProductForm } from "@/components/admin/AdminClient";

export const metadata: Metadata = {
  title: "Edit Product",
};

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const { id } = await params;
  const product = await getProductById(id, true);

  if (!product) {
    notFound();
  }

  const boundUpdateAction = updateProductAction.bind(null, product._id);

  return (
    <div className="space-y-6">
      <Link
        href="/admin/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Products
      </Link>

      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
          Edit Product
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Updating <span className="font-semibold">{product.name}</span>
        </p>
      </div>

      <AdminProductForm
        initialProduct={product}
        submitAction={boundUpdateAction}
        submitLabel="Save Changes"
      />
    </div>
  );
}
