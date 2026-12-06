import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  getCurrentUser,
  handleRouteError,
  parseJsonBody,
  requireAdmin,
} from "@/lib/helpers";
import {
  deleteProduct,
  getProductById,
  updateProduct,
} from "@/lib/services/product.service";
import {
  formatZodFieldErrors,
  productApiSchema,
  productPatchSchema,
} from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    const product = await getProductById(id, user?.role === "ADMIN");

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: product }, { status: 200 });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;

    const parsedJson = await parseJsonBody(request);
    if (!parsedJson.ok) {
      return parsedJson.response;
    }

    const validated = productApiSchema.safeParse(parsedJson.data);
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

    const updated = await updateProduct(id, validated.data);
    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    revalidateTag("products", "max");
    revalidateTag(`product-${id}`, "max");
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${id}`);

    return NextResponse.json({ success: true, data: updated }, { status: 200 });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;

    const parsedJson = await parseJsonBody(request);
    if (!parsedJson.ok) {
      return parsedJson.response;
    }

    const validated = productPatchSchema.safeParse(parsedJson.data);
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

    const updated = await updateProduct(id, validated.data);
    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    revalidateTag("products", "max");
    revalidateTag(`product-${id}`, "max");
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${id}`);

    return NextResponse.json({ success: true, data: updated }, { status: 200 });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;

    await deleteProduct(id);

    revalidateTag("products", "max");
    revalidateTag(`product-${id}`, "max");
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${id}`);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleRouteError(error);
  }
}
