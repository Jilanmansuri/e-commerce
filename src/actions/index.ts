"use server";

import bcrypt from "bcryptjs";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models";
import { requireAdmin, requireUser, ServiceError } from "@/lib/helpers";
import {
  createProduct,
  deleteProduct,
  updateProduct,
} from "@/lib/services/product.service";
import {
  placeOrderFromCart,
  transitionOrderStatus,
} from "@/lib/services/order.service";
import { deleteReview, upsertReview } from "@/lib/services/review.service";
import {
  checkoutSchema,
  formatZodFieldErrors,
  orderStatusUpdateSchema,
  productFormSchema,
  registerSchema,
  reviewSchema,
  type CheckoutFormValues,
  type ProductFormValues,
} from "@/lib/validations";
import type { ActionResult, OrderDTO, OrderStatus } from "@/types";

export interface RegisterActionState extends ActionResult {
  values?: { name: string; email: string };
}

export async function registerAction(
  _prevState: RegisterActionState,
  formData: FormData
): Promise<RegisterActionState> {
  const raw = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted errors.",
      fieldErrors: formatZodFieldErrors(parsed.error),
      values: { name: raw.name, email: raw.email },
    };
  }

  try {
    await connectToDatabase();
    const email = parsed.data.email.toLowerCase();
    const existing = await User.findOne({ email }).select("_id").lean();
    if (existing) {
      return {
        success: false,
        message: "An account with this email already exists.",
        fieldErrors: { email: ["Email is already registered"] },
        values: { name: raw.name, email: raw.email },
      };
    }

    const hashedPassword = await bcrypt.hash(parsed.data.password, 10);
    await User.create({
      name: parsed.data.name,
      email,
      password: hashedPassword,
      role: "USER",
    });

    return {
      success: true,
      message: "Account created successfully! Please sign in.",
    };
  } catch (error) {
    console.error("Register error:", error);
    return {
      success: false,
      message: "Could not create account. Please try again.",
      values: { name: raw.name, email: raw.email },
    };
  }
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}

function parseListField(text: string): string[] {
  return text
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function createProductAction(
  values: ProductFormValues
): Promise<ActionResult<{ id: string }>> {
  const parsed = productFormSchema.safeParse(values);
  if (!parsed.success) {
    return {
      success: false,
      message: "Validation failed. Please check all fields.",
      fieldErrors: formatZodFieldErrors(parsed.error),
    };
  }

  const images = parseListField(parsed.data.imagesText);
  const variants = parseListField(parsed.data.variantsText);
  if (images.length === 0) {
    return {
      success: false,
      message: "At least one valid image URL is required.",
      fieldErrors: { imagesText: ["Provide at least one image URL"] },
    };
  }

  let createdId = "";
  try {
    await requireAdmin();
    const product = await createProduct({
      name: parsed.data.name,
      description: parsed.data.description,
      price: parsed.data.price,
      stock: parsed.data.stock,
      category: parsed.data.category,
      subCategory: parsed.data.subCategory,
      brand: parsed.data.brand,
      images,
      variants: variants.length > 0 ? variants : ["Standard"],
      isFeatured: parsed.data.isFeatured,
      isActive: parsed.data.isActive,
    });
    createdId = product._id;
  } catch (error) {
    if (error instanceof ServiceError) {
      return { success: false, message: error.message };
    }
    console.error("createProductAction error:", error);
    return { success: false, message: "Failed to create product." };
  }

  updateTag("products");
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/categories");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  redirect(`/admin/products?created=${createdId}`);
}

export async function updateProductAction(
  productId: string,
  values: ProductFormValues
): Promise<ActionResult> {
  const parsed = productFormSchema.safeParse(values);
  if (!parsed.success) {
    return {
      success: false,
      message: "Validation failed. Please check all fields.",
      fieldErrors: formatZodFieldErrors(parsed.error),
    };
  }

  const images = parseListField(parsed.data.imagesText);
  const variants = parseListField(parsed.data.variantsText);
  if (images.length === 0) {
    return {
      success: false,
      message: "At least one valid image URL is required.",
      fieldErrors: { imagesText: ["Provide at least one image URL"] },
    };
  }

  try {
    await requireAdmin();
    const updated = await updateProduct(productId, {
      name: parsed.data.name,
      description: parsed.data.description,
      price: parsed.data.price,
      stock: parsed.data.stock,
      category: parsed.data.category,
      subCategory: parsed.data.subCategory,
      brand: parsed.data.brand,
      images,
      variants: variants.length > 0 ? variants : ["Standard"],
      isFeatured: parsed.data.isFeatured,
      isActive: parsed.data.isActive,
    });
    if (!updated) {
      return { success: false, message: "Product not found." };
    }
  } catch (error) {
    if (error instanceof ServiceError) {
      return { success: false, message: error.message };
    }
    console.error("updateProductAction error:", error);
    return { success: false, message: "Failed to update product." };
  }

  updateTag("products");
  updateTag(`product-${productId}`);
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath(`/products/${productId}`);
  revalidatePath("/categories");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  redirect("/admin/products?updated=1");
}

export async function deleteProductAction(
  productId: string
): Promise<ActionResult<{ softDeleted: boolean }>> {
  try {
    await requireAdmin();
    const result = await deleteProduct(productId);
    updateTag("products");
    updateTag(`product-${productId}`);
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${productId}`);
    revalidatePath("/categories");
    revalidatePath("/admin");
    revalidatePath("/admin/products");

    return {
      success: true,
      message: result.softDeleted
        ? "Product deactivated (preserved for existing order history)."
        : "Product permanently deleted.",
      data: { softDeleted: result.softDeleted },
    };
  } catch (error) {
    if (error instanceof ServiceError) {
      return { success: false, message: error.message };
    }
    console.error("deleteProductAction error:", error);
    return { success: false, message: "Failed to delete product." };
  }
}

export async function placeOrderAction(
  values: CheckoutFormValues
): Promise<ActionResult<{ orderId: string }>> {
  const parsed = checkoutSchema.safeParse(values);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check your shipping address details.",
      fieldErrors: formatZodFieldErrors(parsed.error),
    };
  }

  let orderId = "";
  try {
    const user = await requireUser();
    const order = await placeOrderFromCart(user.id, parsed.data);
    orderId = order._id;
  } catch (error) {
    if (error instanceof ServiceError) {
      return { success: false, message: error.message };
    }
    console.error("placeOrderAction error:", error);
    return { success: false, message: "Unable to place order. Please try again." };
  }

  updateTag("products");
  revalidatePath("/orders");
  revalidatePath("/cart");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  redirect(`/orders/${orderId}/success`);
}

export async function updateOrderStatusAction(input: {
  orderId: string;
  nextStatus: OrderStatus;
  note?: string;
}): Promise<ActionResult<OrderDTO>> {
  const parsed = orderStatusUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid status update request.",
      fieldErrors: formatZodFieldErrors(parsed.error),
    };
  }

  try {
    const user = await requireUser();
    const updated = await transitionOrderStatus({
      orderId: parsed.data.orderId,
      nextStatus: parsed.data.nextStatus as OrderStatus,
      actorId: user.id,
      actorRole: user.role,
      note: parsed.data.note,
    });

    updateTag("products");
    revalidatePath("/orders");
    revalidatePath(`/orders/${parsed.data.orderId}`);
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${parsed.data.orderId}`);

    return {
      success: true,
      message: `Order updated to ${updated.status}.`,
      data: updated,
    };
  } catch (error) {
    if (error instanceof ServiceError) {
      return { success: false, message: error.message };
    }
    console.error("updateOrderStatusAction error:", error);
    return { success: false, message: "Could not update order status." };
  }
}

export interface ReviewActionState extends ActionResult {
  values?: { rating: string; comment: string };
}

export async function upsertReviewAction(
  _prevState: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  const raw = {
    productId: String(formData.get("productId") ?? ""),
    rating: String(formData.get("rating") ?? "5"),
    comment: String(formData.get("comment") ?? ""),
  };

  const parsed = reviewSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the review errors.",
      fieldErrors: formatZodFieldErrors(parsed.error),
      values: { rating: raw.rating, comment: raw.comment },
    };
  }

  try {
    const user = await requireUser();
    await upsertReview({
      userId: user.id,
      productId: parsed.data.productId,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    });

    updateTag("products");
    updateTag(`product-${parsed.data.productId}`);
    revalidatePath(`/products/${parsed.data.productId}`);
    revalidatePath("/products");
    revalidatePath("/admin/reviews");

    return { success: true, message: "Your review has been saved." };
  } catch (error) {
    if (error instanceof ServiceError) {
      return {
        success: false,
        message: error.message,
        values: { rating: raw.rating, comment: raw.comment },
      };
    }
    console.error("upsertReviewAction error:", error);
    return {
      success: false,
      message: "Failed to save review.",
      values: { rating: raw.rating, comment: raw.comment },
    };
  }
}

export async function deleteReviewAction(
  reviewId: string
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const { productId } = await deleteReview({
      reviewId,
      actorId: user.id,
      actorRole: user.role,
    });

    updateTag("products");
    updateTag(`product-${productId}`);
    revalidatePath(`/products/${productId}`);
    revalidatePath("/products");
    revalidatePath("/admin/reviews");

    return { success: true, message: "Review deleted." };
  } catch (error) {
    if (error instanceof ServiceError) {
      return { success: false, message: error.message };
    }
    console.error("deleteReviewAction error:", error);
    return { success: false, message: "Failed to delete review." };
  }
}
