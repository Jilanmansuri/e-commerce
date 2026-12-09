"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Banknote,
  Heart,
  Package,
  ShieldCheck,
  ShoppingBag,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { checkoutSchema, type CheckoutFormValues } from "@/lib/validations";
import {
  getAllowedTransitionsForRole,
  type TransitionRule,
} from "@/lib/order-status";
import { placeOrderAction, updateOrderStatusAction } from "@/actions";
import type { OrderStatus, UserRole } from "@/types";

const ACCOUNT_LINKS = [
  { href: "/orders", label: "My Orders", icon: Package },
  { href: "/account", label: "Profile", icon: User },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/cart", label: "Cart", icon: ShoppingBag },
];

export function AccountSidebar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Account navigation"
      className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs space-y-1 dark:border-slate-800 dark:bg-slate-900"
    >
      {ACCOUNT_LINKS.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/account"
            ? pathname === "/account"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/60 dark:text-indigo-300"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            }`}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function CheckoutForm({ defaultName }: { defaultName: string }) {
  const [serverError, setServerError] = useState("");
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: defaultName,
      phone: "",
      addressLine: "",
      city: "",
      state: "",
      pincode: "",
    },
  });

  const onSubmit = (values: CheckoutFormValues) => {
    setServerError("");
    startTransition(async () => {
      const res = await placeOrderAction(values);
      if (res && !res.success) {
        setServerError(res.message);
        if (res.fieldErrors) {
          for (const [field, messages] of Object.entries(res.fieldErrors)) {
            if (messages?.[0]) {
              setError(field as keyof CheckoutFormValues, {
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
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
        Shipping Address
      </h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="fullName" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Full Name
          </label>
          <input
            id="fullName"
            type="text"
            {...register("fullName")}
            aria-describedby={errors.fullName ? "fullName-error" : undefined}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {errors.fullName && (
            <p id="fullName-error" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.fullName.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Phone Number
          </label>
          <input
            id="phone"
            type="tel"
            placeholder="9876543210"
            {...register("phone")}
            aria-describedby={errors.phone ? "phone-error" : undefined}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {errors.phone && (
            <p id="phone-error" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.phone.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="addressLine" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
          Street Address / Apartment
        </label>
        <input
          id="addressLine"
          type="text"
          placeholder="42 Indiranagar 100 Feet Road, Apt 4B"
          {...register("addressLine")}
          aria-describedby={errors.addressLine ? "addressLine-error" : undefined}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        {errors.addressLine && (
          <p id="addressLine-error" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {errors.addressLine.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="city" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            City
          </label>
          <input
            id="city"
            type="text"
            {...register("city")}
            aria-describedby={errors.city ? "city-error" : undefined}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {errors.city && (
            <p id="city-error" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.city.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="state" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            State
          </label>
          <input
            id="state"
            type="text"
            {...register("state")}
            aria-describedby={errors.state ? "state-error" : undefined}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {errors.state && (
            <p id="state-error" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.state.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="pincode" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Pincode
          </label>
          <input
            id="pincode"
            type="text"
            placeholder="560038"
            {...register("pincode")}
            aria-describedby={errors.pincode ? "pincode-error" : undefined}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {errors.pincode && (
            <p id="pincode-error" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.pincode.message}
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 flex items-center justify-between gap-3 dark:border-indigo-900 dark:bg-indigo-950/50">
        <div className="flex items-center gap-3">
          <Banknote className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Cash on Delivery (COD)
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Pay in cash or UPI at your doorstep upon delivery.
            </p>
          </div>
        </div>
        <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
      </div>

      {serverError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
          {serverError}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-xl bg-indigo-600 py-3.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors shadow-xs"
      >
        {isPending ? "Placing Order..." : "Place Order (Cash on Delivery)"}
      </button>
    </form>
  );
}

export function OrderStatusActions({
  orderId,
  currentStatus,
  role,
  deliveredAt,
}: {
  orderId: string;
  currentStatus: OrderStatus;
  role: UserRole;
  deliveredAt?: string | null;
}) {
  const router = useRouter();
  const [confirmRule, setConfirmRule] = useState<TransitionRule | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const allowedRules = getAllowedTransitionsForRole(
    currentStatus,
    role,
    deliveredAt
  );

  if (allowedRules.length === 0) {
    return role === "ADMIN" ? (
      <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
        This order is in a terminal status ({currentStatus}). No further status
        transitions are permitted.
      </p>
    ) : null;
  }

  const executeTransition = (rule: TransitionRule, reasonText: string) => {
    setError("");
    startTransition(async () => {
      const res = await updateOrderStatusAction({
        orderId,
        nextStatus: rule.to,
        note: reasonText || undefined,
      });

      if (!res.success) {
        setError(res.message);
        toast.error(res.message);
        return;
      }

      toast.success(res.message);
      setConfirmRule(null);
      setNote("");
      router.refresh();
    });
  };

  const handleRuleClick = (rule: TransitionRule) => {
    if (rule.requiresReason) {
      setConfirmRule(rule);
      setError("");
    } else {
      executeTransition(rule, `${rule.label} by ${role.toLowerCase()}`);
    }
  };

  const handleConfirmForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmRule) return;
    if (note.trim().length < 3) {
      setError("Please provide a short reason (at least 3 characters).");
      return;
    }
    executeTransition(confirmRule, note.trim());
  };

  const buttonTone = (tone: TransitionRule["tone"]) => {
    switch (tone) {
      case "success":
        return "bg-emerald-600 text-white hover:bg-emerald-700";
      case "danger":
        return "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950";
      case "warning":
        return "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-950";
      case "primary":
      default:
        return "bg-indigo-600 text-white hover:bg-indigo-700";
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        {allowedRules.map((rule) => (
          <button
            key={rule.to}
            type="button"
            disabled={isPending}
            onClick={() => handleRuleClick(rule)}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60 ${buttonTone(
              rule.tone
            )}`}
          >
            {isPending && !confirmRule ? "Updating..." : rule.label}
          </button>
        ))}
      </div>

      {confirmRule && (
        <form
          onSubmit={handleConfirmForm}
          className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3 dark:border-slate-700 dark:bg-slate-800/60"
        >
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Confirm Action: {confirmRule.label}
          </p>
          <div>
            <label htmlFor="order-status-note" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Reason / Note (required)
            </label>
            <textarea
              id="order-status-note"
              rows={2}
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Enter reason..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          {error && (
            <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-60"
            >
              {isPending ? "Saving..." : `Confirm ${confirmRule.label}`}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmRule(null);
                setNote("");
                setError("");
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!confirmRule && error && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
