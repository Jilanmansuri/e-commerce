import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  getCurrentUser,
  handleRouteError,
  parseJsonBody,
  requireAdmin,
} from "@/lib/helpers";
import { createProduct, listProducts } from "@/lib/services/product.service";
import { formatZodFieldErrors, productApiSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const includeInactiveParam = sp.get("includeInactive") === "true";

    let includeInactive = false;
    if (includeInactiveParam) {
      const user = await getCurrentUser();
      includeInactive = user?.role === "ADMIN";
    }

    const result = await listProducts({
      search: sp.get("search") ?? undefined,
      category: sp.get("category") ?? undefined,
      subCategory: sp.get("subCategory") ?? undefined,
      brand: sp.get("brand") ?? undefined,
      minPrice: sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined,
      maxPrice: sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined,
      sort: sp.get("sort") ?? undefined,
      page: sp.get("page") ? Number(sp.get("page")) : 1,
      limit: sp.get("limit") ? Number(sp.get("limit")) : 12,
      includeInactive,
    });

    return NextResponse.json({ success: true, ...result }, { status: 200 });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();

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

    const product = await createProduct(validated.data);
    revalidateTag("products", "max");
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/categories");

    return NextResponse.json({ success: true, data: product }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
