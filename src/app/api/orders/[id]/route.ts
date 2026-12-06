import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  handleRouteError,
  parseJsonBody,
  requireUser,
} from "@/lib/helpers";
import {
  getOrderByIdForActor,
  transitionOrderStatus,
} from "@/lib/services/order.service";
import { ORDER_STATUSES } from "@/lib/order-status";
import type { OrderStatus } from "@/types";

const patchOrderSchema = z.object({
  nextStatus: z.enum(ORDER_STATUSES as [string, ...string[]]),
  note: z.string().trim().max(400).optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const order = await getOrderByIdForActor(id, {
      id: user.id,
      role: user.role,
    });

    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: order }, { status: 200 });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;

    const parsedJson = await parseJsonBody(request);
    if (!parsedJson.ok) {
      return parsedJson.response;
    }

    const validated = patchOrderSchema.safeParse(parsedJson.data);
    if (!validated.success) {
      return NextResponse.json(
        { success: false, message: "Invalid status update payload" },
        { status: 400 }
      );
    }

    const updated = await transitionOrderStatus({
      orderId: id,
      nextStatus: validated.data.nextStatus as OrderStatus,
      actorId: user.id,
      actorRole: user.role,
      note: validated.data.note,
    });

    revalidatePath("/orders");
    revalidatePath(`/orders/${id}`);
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${id}`);

    return NextResponse.json({ success: true, data: updated }, { status: 200 });
  } catch (error) {
    return handleRouteError(error);
  }
}
