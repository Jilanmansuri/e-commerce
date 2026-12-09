"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/lib/stores/cart.store";
import { registerAction, type RegisterActionState } from "@/actions";

export function LoginForm({
  callbackUrl,
  googleEnabled,
}: {
  callbackUrl: string;
  googleEnabled: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setPending(true);

    try {
      const res = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });

      if (!res || res.error) {
        setError("Invalid email or password.");
        setPending(false);
        return;
      }

      const cartState = useCartStore.getState();
      const guestItems =
        cartState.syncedUserId === null ? cartState.items : [];

      const cartRes = await fetch("/api/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mergeItems: guestItems.map((i) => ({
            productId: i.productId,
            variant: i.variant,
            quantity: i.quantity,
          })),
        }),
      });
      if (cartRes.ok) {
        const cartJson = await cartRes.json();
        if (Array.isArray(cartJson.data)) {
          useCartStore.getState().setItems(cartJson.data);
        }
      }

      const sessionRes = await fetch("/api/auth/session");
      if (sessionRes.ok) {
        const sessionData = await sessionRes.json();
        if (sessionData?.user?.id) {
          useCartStore.getState().setSyncedUserId(sessionData.user.id);
        }
      }

      router.push(callbackUrl || "/");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
      setPending(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm space-y-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
          Welcome back
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Sign in to access your orders, wishlist, and checkout.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Email address
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
        >
          {pending ? "Signing in..." : "Sign In"}
        </button>
      </form>

      {googleEnabled && (
        <>
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            <span className="mx-3 text-xs font-medium uppercase text-slate-400">or</span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          </div>
          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: callbackUrl || "/" })}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            Continue with Google
          </button>
        </>
      )}

      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Don&apos;t have an account?{" "}
        <Link
          href={`/register${
            callbackUrl && callbackUrl !== "/"
              ? `?callbackUrl=${encodeURIComponent(callbackUrl)}`
              : ""
          }`}
          className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          Register
        </Link>
      </p>
    </div>
  );
}

export function RegisterForm({
  callbackUrl,
  googleEnabled,
}: {
  callbackUrl: string;
  googleEnabled: boolean;
}) {
  const router = useRouter();
  const initialState: RegisterActionState = { success: false, message: "" };
  const [state, formAction, isPending] = useActionState(
    registerAction,
    initialState
  );

  useEffect(() => {
    if (state.success) {
      const loginUrl =
        callbackUrl && callbackUrl !== "/"
          ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
          : "/login";
      const timer = setTimeout(() => router.push(loginUrl), 900);
      return () => clearTimeout(timer);
    }
  }, [state.success, callbackUrl, router]);

  return (
    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm space-y-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
          Create an account
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Join NovaCart to place orders, track deliveries, and save items.
        </p>
      </div>

      <form action={formAction} className="space-y-4">
        <div>
          <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Full Name
          </label>
          <input
            id="reg-name"
            name="name"
            type="text"
            required
            defaultValue={state.values?.name ?? ""}
            aria-describedby={state.fieldErrors?.name ? "reg-name-err" : undefined}
            placeholder="Aarav Sharma"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {state.fieldErrors?.name && (
            <p id="reg-name-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {state.fieldErrors.name[0]}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Email Address
          </label>
          <input
            id="reg-email"
            name="email"
            type="email"
            required
            defaultValue={state.values?.email ?? ""}
            aria-describedby={state.fieldErrors?.email ? "reg-email-err" : undefined}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {state.fieldErrors?.email && (
            <p id="reg-email-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {state.fieldErrors.email[0]}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Password
          </label>
          <input
            id="reg-password"
            name="password"
            type="password"
            required
            aria-describedby={state.fieldErrors?.password ? "reg-pass-err" : undefined}
            placeholder="Minimum 6 characters"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {state.fieldErrors?.password && (
            <p id="reg-pass-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {state.fieldErrors.password[0]}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="reg-confirm" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Confirm Password
          </label>
          <input
            id="reg-confirm"
            name="confirmPassword"
            type="password"
            required
            aria-describedby={state.fieldErrors?.confirmPassword ? "reg-confirm-err" : undefined}
            placeholder="Re-enter password"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {state.fieldErrors?.confirmPassword && (
            <p id="reg-confirm-err" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {state.fieldErrors.confirmPassword[0]}
            </p>
          )}
        </div>

        {state.message && (
          <p
            role="alert"
            className={`rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
              state.success
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
            }`}
          >
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
        >
          {isPending ? "Creating account..." : "Create Account"}
        </button>
      </form>

      {googleEnabled && (
        <>
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            <span className="mx-3 text-xs font-medium uppercase text-slate-400">or</span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          </div>
          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: callbackUrl || "/" })}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            Continue with Google
          </button>
        </>
      )}

      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
