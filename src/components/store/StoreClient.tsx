"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Heart, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/hooks/use-cart";
import { useWishlistStore } from "@/lib/stores/wishlist.store";
import { formatCurrency } from "@/lib/order-status";
import { contactSchema, formatZodFieldErrors } from "@/lib/validations";
import type { ProductDTO } from "@/types";

export function BackButton({ label = "Back" }: { label?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.back()}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 transition-colors"
    >
      <ArrowLeft className="h-4 w-4" />
      {label}
    </button>
  );
}

export function WishlistButton({
  productId,
  productName,
  size = "icon",
}: {
  productId: string;
  productName: string;
  size?: "icon" | "button";
}) {
  const hasHydrated = useWishlistStore((s) => s.hasHydrated);
  const productIds = useWishlistStore((s) => s.productIds);
  const toggle = useWishlistStore((s) => s.toggle);
  const active = hasHydrated && productIds.includes(productId);

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggle(productId);
    toast.success(
      added
        ? `Added "${productName}" to wishlist`
        : `Removed "${productName}" from wishlist`
    );
  };

  if (size === "button") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={active}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
          active
            ? "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-400"
            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        }`}
      >
        <Heart className={`h-4 w-4 ${active ? "fill-rose-500 text-rose-500" : ""}`} />
        {active ? "Saved in Wishlist" : "Save to Wishlist"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={
        active
          ? `Remove ${productName} from wishlist`
          : `Save ${productName} to wishlist`
      }
      aria-pressed={active}
      className={`rounded-full p-2 border shadow-xs transition-colors ${
        active
          ? "border-rose-200 bg-rose-50 text-rose-500 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/80"
          : "border-slate-200 bg-white/90 text-slate-500 hover:text-rose-500 hover:bg-white dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300 dark:hover:bg-slate-800"
      }`}
    >
      <Heart className={`h-4 w-4 ${active ? "fill-rose-500" : ""}`} />
    </button>
  );
}

export function ProductActions({ product }: { product: ProductDTO }) {
  const variants =
    product.variants.length > 0 ? product.variants : ["Standard"];
  const [selectedVariant, setSelectedVariant] = useState(variants[0]);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const { addItem } = useCart();

  const outOfStock = product.stock <= 0;

  const handleAddToCart = async () => {
    if (outOfStock) return;
    setAdding(true);
    try {
      await addItem({
        productId: product._id,
        name: product.name,
        price: product.price,
        image: product.images[0] || "/images/logo.svg",
        variant: selectedVariant,
        quantity,
        stock: product.stock,
      });
      toast.success(`Added ${quantity} × ${product.name} to cart`);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
          Select Variant
        </span>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {variants.map((variant) => {
            const active = selectedVariant === variant;
            return (
              <button
                key={variant}
                type="button"
                onClick={() => setSelectedVariant(variant)}
                aria-pressed={active}
                className={`rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600"
                }`}
              >
                {variant}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
          Quantity
        </span>
        <div className="mt-2.5 inline-flex items-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={outOfStock || quantity <= 1}
            aria-label="Decrease quantity"
            className="p-2.5 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white disabled:opacity-40"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span
            className="w-12 text-center text-sm font-semibold text-slate-900 dark:text-slate-100"
            aria-live="polite"
          >
            {outOfStock ? 0 : quantity}
          </span>
          <button
            type="button"
            onClick={() =>
              setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))
            }
            disabled={outOfStock || quantity >= product.stock}
            aria-label="Increase quantity"
            className="p-2.5 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={outOfStock || adding}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 transition-colors shadow-xs"
        >
          <ShoppingCart className="h-4 w-4" />
          {outOfStock ? "Out of Stock" : adding ? "Adding..." : "Add to Cart"}
        </button>

        <WishlistButton
          productId={product._id}
          productName={product.name}
          size="button"
        />
      </div>
    </div>
  );
}

export function WishlistGridClient({
  allProducts,
}: {
  allProducts: ProductDTO[];
}) {
  const productIds = useWishlistStore((s) => s.productIds);
  const hasHydrated = useWishlistStore((s) => s.hasHydrated);
  const removeFromWishlist = useWishlistStore((s) => s.remove);
  const { addItem } = useCart();

  if (!hasHydrated) {
    return (
      <div className="h-64 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 animate-pulse" />
    );
  }

  const displayed = allProducts.filter((p) => productIds.includes(p._id));

  if (displayed.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3 dark:border-slate-700 dark:bg-slate-900">
        <Heart className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
        <p className="text-base font-bold text-slate-800 dark:text-slate-200">
          Your wishlist is empty
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Tap the heart icon on any product to save it for later.
        </p>
        <Link
          href="/products"
          className="inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {displayed.map((product) => (
        <div
          key={product._id}
          className="flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <Link
            href={`/products/${product._id}`}
            className="relative aspect-square bg-slate-50 dark:bg-slate-800"
          >
            <Image
              src={product.images[0] || "/images/logo.svg"}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 100vw, 33vw"
              className="object-cover"
            />
          </Link>

          <div className="flex flex-1 flex-col p-4 space-y-3">
            <div>
              <p className="text-xs font-semibold uppercase text-indigo-600 dark:text-indigo-400">
                {product.brand}
              </p>
              <Link
                href={`/products/${product._id}`}
                className="text-sm font-bold text-slate-900 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400 line-clamp-1"
              >
                {product.name}
              </Link>
              <p className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                {formatCurrency(product.price)}
              </p>
            </div>

            <div className="mt-auto flex items-center gap-2">
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={async () => {
                  await addItem({
                    productId: product._id,
                    name: product.name,
                    price: product.price,
                    image: product.images[0] || "/images/logo.svg",
                    variant: product.variants[0] || "Standard",
                    quantity: 1,
                    stock: product.stock,
                  });
                  toast.success(`Added "${product.name}" to cart`);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                {product.stock > 0 ? "Move to Cart" : "Out of Stock"}
              </button>

              <button
                type="button"
                aria-label={`Remove ${product.name} from wishlist`}
                onClick={() => {
                  removeFromWishlist(product._id);
                  toast.success("Removed from wishlist");
                }}
                className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ContactForm() {
  const [values, setValues] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [statusMessage, setStatusMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(formatZodFieldErrors(parsed.error));
      setStatusMessage({
        ok: false,
        text: "Please fix the errors in your message.",
      });
      return;
    }
    setFieldErrors({});
    setStatusMessage({
      ok: true,
      text: "Thank you for reaching out! Our support team will reply within 24 hours.",
    });
    setValues({ name: "", email: "", subject: "", message: "" });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <label htmlFor="contact-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Full Name
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          value={values.name}
          onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
          aria-describedby={fieldErrors.name ? "contact-name-err" : undefined}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          placeholder="Your name"
        />
        {fieldErrors.name && (
          <p id="contact-name-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {fieldErrors.name[0]}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="contact-email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Email Address
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          value={values.email}
          onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
          aria-describedby={fieldErrors.email ? "contact-email-err" : undefined}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          placeholder="you@example.com"
        />
        {fieldErrors.email && (
          <p id="contact-email-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {fieldErrors.email[0]}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="contact-subject" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Subject
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          value={values.subject}
          onChange={(e) => setValues((v) => ({ ...v, subject: e.target.value }))}
          aria-describedby={fieldErrors.subject ? "contact-subject-err" : undefined}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          placeholder="Order question or product inquiry"
        />
        {fieldErrors.subject && (
          <p id="contact-subject-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {fieldErrors.subject[0]}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          value={values.message}
          onChange={(e) => setValues((v) => ({ ...v, message: e.target.value }))}
          aria-describedby={fieldErrors.message ? "contact-msg-err" : undefined}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          placeholder="How can we help?"
        />
        {fieldErrors.message && (
          <p id="contact-msg-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {fieldErrors.message[0]}
          </p>
        )}
      </div>

      {statusMessage && (
        <div
          role="alert"
          className={`rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
            statusMessage.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      <button
        type="submit"
        className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
      >
        Send Message
      </button>
    </form>
  );
}
