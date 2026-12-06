import { NextResponse } from "next/server";
import { handleRouteError, requireAdmin } from "@/lib/helpers";
import { getAdminDashboardStats } from "@/lib/services/stats.service";

export async function GET() {
  try {
    await requireAdmin();
    const stats = await getAdminDashboardStats();
    return NextResponse.json({ success: true, data: stats }, { status: 200 });
  } catch (error) {
    return handleRouteError(error);
  }
}
