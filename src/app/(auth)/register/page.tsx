import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { isGoogleAuthConfigured } from "@/auth";
import { getCurrentUser } from "@/lib/helpers";
import { Footer, Navbar } from "@/components/store/StoreShell";
import { RegisterForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = {
  title: "Register",
};

async function RegisterContent({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  await connection();
  const [user, sp] = await Promise.all([getCurrentUser(), searchParams]);
  const callbackUrl = sp.callbackUrl || "/";

  if (user) {
    redirect(callbackUrl.startsWith("/") ? callbackUrl : "/");
  }

  return (
    <RegisterForm
      callbackUrl={callbackUrl.startsWith("/") ? callbackUrl : "/"}
      googleEnabled={isGoogleAuthConfigured}
    />
  );
}

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Suspense
          fallback={
            <div className="w-full max-w-md h-[460px] rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 animate-pulse" />
          }
        >
          <RegisterContent searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
