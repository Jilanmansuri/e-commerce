import { NextResponse, type NextRequest } from "next/server";
import { handleRouteError } from "@/lib/helpers";
import { getProductById } from "@/lib/services/product.service";
import { getProductReviews } from "@/lib/services/review.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const product = await getProductById(id);
    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    const reviews = await getProductReviews(id);
    return NextResponse.json({ success: true, data: reviews }, { status: 200 });
  } catch (error) {
    return handleRouteError(error);
  }
}
