import { NextResponse, type NextRequest } from "next/server";
import {
  handleRouteError,
  parseJsonBody,
  requireUser,
} from "@/lib/helpers";
import {
  getUserCart,
  mergeUserCart,
  replaceUserCart,
} from "@/lib/services/cart.service";
import { cartPutSchema, formatZodFieldErrors } from "@/lib/validations";

export async function GET() {
  try {
    const user = await requireUser();
    const items = await getUserCart(user.id);
    return NextResponse.json({ success: true, data: items }, { status: 200 });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await requireUser();

    const parsedJson = await parseJsonBody(request);
    if (!parsedJson.ok) {
      return parsedJson.response;
    }

    const validated = cartPutSchema.safeParse(parsedJson.data);
    if (!validated.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation failed",
          fieldErrors: formatZodFieldErrors(validated.error),
        },
        { status: 400 }
      );
    }

    const { mergeItems, replaceItems } = validated.data;
    if (mergeItems) {
      const items = await mergeUserCart(user.id, mergeItems);
      return NextResponse.json({ success: true, data: items }, { status: 200 });
    }

    if (replaceItems) {
      const items = await replaceUserCart(user.id, replaceItems);
      return NextResponse.json({ success: true, data: items }, { status: 200 });
    }

    const items = await getUserCart(user.id);
    return NextResponse.json({ success: true, data: items }, { status: 200 });
  } catch (error) {
    return handleRouteError(error);
  }
}
