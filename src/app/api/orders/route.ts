import { NextResponse, type NextRequest } from "next/server";
import { handleRouteError, requireUser } from "@/lib/helpers";
import { getAdminOrders, getUserOrders } from "@/lib/services/order.service";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const sp = request.nextUrl.searchParams;

    if (user.role === "ADMIN") {
      const result = await getAdminOrders({
        status: sp.get("status") ?? "ALL",
        search: sp.get("search") ?? undefined,
        page: sp.get("page") ? Number(sp.get("page")) : 1,
        limit: sp.get("limit") ? Number(sp.get("limit")) : 20,
      });
      return NextResponse.json({ success: true, ...result }, { status: 200 });
    }

    const filter = (sp.get("filter") ?? "ALL") as
      | "ALL"
      | "ACTIVE"
      | "DELIVERED"
      | "CANCELLED"
      | "RETURNS";
    const orders = await getUserOrders(user.id, filter);
    return NextResponse.json({ success: true, orders }, { status: 200 });
  } catch (error) {
    return handleRouteError(error);
  }
}
