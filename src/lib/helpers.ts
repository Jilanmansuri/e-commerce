import { NextResponse } from "next/server";
import { connection } from "next/server";
import { redirect, unstable_rethrow } from "next/navigation";
import { auth } from "@/auth";
import type { UserRole } from "@/types";

export class ServiceError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  image?: string;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    name: session.user.name ?? "Customer",
    email: session.user.email ?? "",
    role: session.user.role ?? "USER",
    image: session.user.image ?? undefined,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new ServiceError("Authentication required", 401);
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new ServiceError("Admin access required", 403);
  return user;
}

export async function requirePageUser(
  callbackUrl: string
): Promise<SessionUser> {
  await connection();
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }
  return user;
}

export async function requireAdminPage(): Promise<SessionUser> {
  await connection();
  return requireAdmin();
}

export async function parseJsonBody(
  request: Request
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  try {
    const data = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: "Malformed JSON request body" },
        { status: 400 }
      ),
    };
  }
}

export function handleRouteError(error: unknown): NextResponse {
  unstable_rethrow(error);
  if (error instanceof ServiceError) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: error.status }
    );
  }
  console.error("API route error:", error);
  return NextResponse.json(
    { success: false, message: "An unexpected server error occurred" },
    { status: 500 }
  );
}
