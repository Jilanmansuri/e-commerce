import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { createProductAction } from "@/actions";
import { AdminProductForm } from "@/components/admin/AdminClient";

export const metadata: Metadata = {
  title: "Add Product",
};

export default function AdminNewProductPage() {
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
          Add New Product
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Validated with React Hook Form + shared Zod schema.
        </p>
      </div>

      <AdminProductForm
        submitAction={createProductAction}
        submitLabel="Create Product"
      />
    </div>
  );
}
