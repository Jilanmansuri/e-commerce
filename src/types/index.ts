import type { DefaultSession } from "next-auth";

export type UserRole = "USER" | "ADMIN";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    role: UserRole;
  }
}

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REJECTED"
  | "RETURN_REQUESTED"
  | "RETURNED"
  | "RETURN_REJECTED";

export interface ProductDTO {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  subCategory: string;
  brand: string;
  images: string[];
  variants: string[];
  rating: number;
  numReviews: number;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartItemDTO {
  productId: string;
  name: string;
  price: number;
  image: string;
  variant: string;
  quantity: number;
  stock: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderItemSnapshot {
  product: string;
  name: string;
  image: string;
  price: number;
  variant: string;
  quantity: number;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  changedBy: string;
  changedByName?: string;
  role: UserRole;
  note?: string;
  changedAt: string;
}

export interface OrderDTO {
  _id: string;
  orderNumber: string;
  user: string | { _id: string; name: string; email: string };
  items: OrderItemSnapshot[];
  shippingAddress: ShippingAddress;
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: "COD";
  status: OrderStatus;
  statusHistory: OrderStatusHistoryEntry[];
  deliveredAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewDTO {
  _id: string;
  product: string | { _id: string; name: string; images?: string[] };
  user: string | { _id: string; name: string; image?: string };
  rating: number;
  comment: string;
  verifiedPurchase?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ActionResult<T = undefined> {
  success: boolean;
  message: string;
  fieldErrors?: Record<string, string[]>;
  data?: T;
}
