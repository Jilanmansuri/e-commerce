import { z } from "zod";
import { ORDER_STATUSES } from "@/lib/order-status";

export function formatZodFieldErrors(
  error: z.ZodError
): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : "_form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = [];
    }
    fieldErrors[key].push(issue.message);
  }
  return fieldErrors;
}

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(80, "Full name must be under 80 characters"),
    email: z.string().trim().email("Please enter a valid email address"),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .max(100, "Password is too long"),
    confirmPassword: z.string().min(6, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const productFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Product name must be at least 2 characters")
    .max(160, "Product name must be at most 160 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(4000, "Description is too long"),
  price: z.coerce
    .number({ error: "Price must be a valid number" })
    .min(1, "Price must be at least 1"),
  stock: z.coerce
    .number({ error: "Stock must be a valid integer" })
    .int("Stock must be a whole number")
    .min(0, "Stock cannot be negative"),
  category: z.string().trim().min(2, "Category is required"),
  subCategory: z.string().trim().min(2, "Sub-category is required"),
  brand: z.string().trim().min(2, "Brand is required"),
  imagesText: z
    .string()
    .trim()
    .min(1, "At least one image URL or path is required"),
  variantsText: z
    .string()
    .trim()
    .min(1, "At least one variant is required (e.g. Standard)"),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const productApiSchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().min(10).max(4000),
  price: z.coerce.number().min(1),
  stock: z.coerce.number().int().min(0),
  category: z.string().trim().min(2),
  subCategory: z.string().trim().min(2),
  brand: z.string().trim().min(2),
  images: z.array(z.string().trim().min(1)).min(1, "At least one image is required"),
  variants: z.array(z.string().trim().min(1)).min(1).default(["Standard"]),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const productPatchSchema = productApiSchema.partial();

export const checkoutSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name is too long"),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid 10–15 digit phone number"),
  addressLine: z
    .string()
    .trim()
    .min(5, "Address line must be at least 5 characters")
    .max(250, "Address line is too long"),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().min(2, "State is required").max(80),
  pincode: z
    .string()
    .trim()
    .regex(/^[0-9]{5,6}$/, "Enter a valid 5 or 6 digit pincode"),
});

export const reviewSchema = z.object({
  productId: z.string().trim().min(1, "Product ID is required"),
  rating: z.coerce
    .number({ error: "Rating must be a number" })
    .int("Rating must be a whole number")
    .min(1, "Rating must be between 1 and 5")
    .max(5, "Rating must be between 1 and 5"),
  comment: z
    .string()
    .trim()
    .min(5, "Review comment must be at least 5 characters")
    .max(1000, "Review comment must be under 1000 characters"),
});

export const orderStatusUpdateSchema = z.object({
  orderId: z.string().trim().min(1, "Order ID is required"),
  nextStatus: z.enum(ORDER_STATUSES as [string, ...string[]]),
  note: z.string().trim().max(400, "Reason must be under 400 characters").optional(),
});

export const cartItemInputSchema = z.object({
  productId: z.string().trim().min(1),
  variant: z.string().trim().min(1).default("Standard"),
  quantity: z.coerce.number().int().min(1).max(99),
});

export const cartPutSchema = z.object({
  mergeItems: z.array(cartItemInputSchema).optional(),
  replaceItems: z.array(cartItemInputSchema).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  email: z.string().trim().email("Valid email is required"),
  subject: z.string().trim().min(3, "Subject is required"),
  message: z.string().trim().min(10, "Message must be at least 10 characters"),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;
export type ProductApiInput = z.infer<typeof productApiSchema>;
export type CheckoutFormValues = z.infer<typeof checkoutSchema>;
