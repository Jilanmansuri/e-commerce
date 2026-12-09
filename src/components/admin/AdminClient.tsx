"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  LayoutDashboard,
  MessageSquare,
  Package,
  ShoppingCart,
  Store,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { productFormSchema, type ProductFormValues } from "@/lib/validations";
import { deleteProductAction } from "@/actions";
import type { ActionResult, ProductDTO } from "@/types";

const ADMIN_LINKS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquare },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full md:w-64 shrink-0 bg-slate-900 text-slate-100 flex flex-col">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
        <Link href="/admin" className="flex items-center gap-2.5">
          <Image
            src="/images/logo-mark.svg"
            alt="NovaCart"
            width={34}
            height={34}
            className="h-8.5 w-8.5 shrink-0"
          />
          <div>
            <p className="text-sm font-bold leading-none text-white">NovaCart</p>
            <p className="text-[11px] font-medium text-indigo-300 mt-0.5">
              Admin Console
            </p>
          </div>
        </Link>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 p-3 space-y-1">
        {ADMIN_LINKS.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <Store className="h-4 w-4 text-indigo-400" />
          View Storefront
        </Link>
      </div>
    </aside>
  );
}

export function DeleteProductButton({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteProductAction(productId);
      if (res.success) {
        toast.success(res.message);
        setConfirming(false);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  if (confirming) {
    return (
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleDelete}
          disabled={isPending}
          className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
        >
          {isPending ? "..." : "Confirm"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          No
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      aria-label={`Delete ${productName}`}
      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60"
    >
      <Trash2 className="h-3.5 w-3.5" />
      Delete
    </button>
  );
}

export function AdminProductForm({
  initialProduct,
  submitAction,
  submitLabel,
}: {
  initialProduct?: ProductDTO;
  submitAction: (values: ProductFormValues) => Promise<ActionResult<unknown>>;
  submitLabel: string;
}) {
  const [serverError, setServerError] = useState("");
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema) as Resolver<ProductFormValues>,
    defaultValues: {
      name: initialProduct?.name ?? "",
      description: initialProduct?.description ?? "",
      price: initialProduct?.price ?? 999,
      stock: initialProduct?.stock ?? 10,
      category: initialProduct?.category ?? "electronics",
      subCategory: initialProduct?.subCategory ?? "mobile",
      brand: initialProduct?.brand ?? "",
      imagesText:
        initialProduct?.images.join("\n") ??
        "/images/products/aerophone-x15-pro-5g.jpg",
      variantsText: initialProduct?.variants.join(", ") ?? "Standard",
      isFeatured: initialProduct?.isFeatured ?? false,
      isActive: initialProduct?.isActive ?? true,
    },
  });

  const onSubmit = (values: ProductFormValues) => {
    setServerError("");
    startTransition(async () => {
      const res = await submitAction(values);
      if (res && !res.success) {
        setServerError(res.message);
        if (res.fieldErrors) {
          for (const [field, messages] of Object.entries(res.fieldErrors)) {
            if (messages?.[0]) {
              setError(field as keyof ProductFormValues, {
                message: messages[0],
              });
            }
          }
        }
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5 max-w-3xl dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="prod-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Product Name
          </label>
          <input
            id="prod-name"
            type="text"
            {...register("name")}
            aria-describedby={errors.name ? "prod-name-err" : undefined}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {errors.name && (
            <p id="prod-name-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.name.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="prod-brand" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Brand
          </label>
          <input
            id="prod-brand"
            type="text"
            {...register("brand")}
            aria-describedby={errors.brand ? "prod-brand-err" : undefined}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {errors.brand && (
            <p id="prod-brand-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.brand.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="prod-price" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Price (INR)
          </label>
          <input
            id="prod-price"
            type="number"
            min={1}
            {...register("price")}
            aria-describedby={errors.price ? "prod-price-err" : undefined}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {errors.price && (
            <p id="prod-price-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.price.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="prod-category" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Category
          </label>
          <input
            id="prod-category"
            type="text"
            placeholder="electronics, fashion, home, accessories"
            {...register("category")}
            aria-describedby={errors.category ? "prod-cat-err" : undefined}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {errors.category && (
            <p id="prod-cat-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.category.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="prod-subcategory" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Sub-category
          </label>
          <input
            id="prod-subcategory"
            type="text"
            placeholder="mobile, laptops, audio, footwear..."
            {...register("subCategory")}
            aria-describedby={errors.subCategory ? "prod-subcat-err" : undefined}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {errors.subCategory && (
            <p id="prod-subcat-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.subCategory.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="prod-stock" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Stock Quantity
          </label>
          <input
            id="prod-stock"
            type="number"
            min={0}
            {...register("stock")}
            aria-describedby={errors.stock ? "prod-stock-err" : undefined}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {errors.stock && (
            <p id="prod-stock-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.stock.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="prod-variants" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Variants (comma-separated)
          </label>
          <input
            id="prod-variants"
            type="text"
            placeholder="128GB / Black, 256GB / Silver"
            {...register("variantsText")}
            aria-describedby={errors.variantsText ? "prod-variants-err" : undefined}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {errors.variantsText && (
            <p id="prod-variants-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.variantsText.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="prod-images" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Image URLs (one per line or comma-separated)
        </label>
        <textarea
          id="prod-images"
          rows={2}
          {...register("imagesText")}
          aria-describedby={errors.imagesText ? "prod-images-err" : undefined}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        {errors.imagesText && (
          <p id="prod-images-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {errors.imagesText.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="prod-description" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Description
        </label>
        <textarea
          id="prod-description"
          rows={4}
          {...register("description")}
          aria-describedby={errors.description ? "prod-desc-err" : undefined}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        {errors.description && (
          <p id="prod-desc-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-6">
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            {...register("isFeatured")}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Featured on Home Page
        </label>

        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            {...register("isActive")}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Active in Storefront
        </label>
      </div>

      {serverError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
          {serverError}
        </p>
      )}

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
        >
          {isPending ? "Saving..." : submitLabel}
        </button>
        <Link
          href="/admin/products"
          className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
