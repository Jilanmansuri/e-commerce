import { Suspense, type ReactNode } from "react";
import { headers } from "next/headers";
import { requirePageUser } from "@/lib/helpers";
import { Footer, Navbar } from "@/components/store/StoreShell";
import { AccountSidebar } from "@/components/account/AccountClient";

async function AccountAuthGate({ children }: { children: ReactNode }) {
  const headerList = await headers();
  const currentPath = headerList.get("x-pathname") || "/account";
  await requirePageUser(currentPath);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <aside className="lg:col-span-3">
        <AccountSidebar />
      </aside>
      <div className="lg:col-span-9">{children}</div>
    </div>
  );
}

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="h-72 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 animate-pulse" />
          }
        >
          <AccountAuthGate>{children}</AccountAuthGate>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
