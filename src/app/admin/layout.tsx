import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/helpers";
import { AdminSidebar } from "@/components/admin/AdminClient";
import { ThemeToggle } from "@/components/store/NavbarClient";

async function AdminAuthGate({ children }: { children: ReactNode }) {
  await connection();
  const headerList = await headers();
  const currentPath = headerList.get("x-pathname") || "/admin";
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?callbackUrl=${encodeURIComponent(currentPath)}`);
  }

  if (user.role !== "ADMIN") {
    return (
      <div className="flex flex-1 items-center justify-center p-6 min-h-screen bg-slate-100 dark:bg-slate-950">
        <div className="max-w-md rounded-3xl border border-rose-200 bg-white p-10 text-center shadow-sm space-y-4 dark:border-rose-900 dark:bg-slate-900">
          <ShieldAlert className="mx-auto h-12 w-12 text-rose-500" />
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            Access Denied
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            This area is restricted to store administrators. Your account (
            <span className="font-medium">{user.email}</span>) does not have
            ADMIN privileges.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              href="/"
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Return to Storefront
            </Link>
            <Link
              href="/orders"
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              My Orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-100 dark:bg-slate-950">
      <AdminSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-slate-200 bg-white px-6 flex items-center justify-between dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Store Administration
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Welcome, {user.name}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white dark:bg-indigo-600">
              ADMIN
            </span>
          </div>
        </header>
        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 dark:bg-slate-950 p-8">
          <div className="h-96 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />
        </div>
      }
    >
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
