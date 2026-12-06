import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { Cart, Order, Product, RevenueEntry, User } from "@/models";
import {
  calculateShippingFee,
  canTransitionOrder,
  RESTORES_STOCK_STATUSES,
} from "@/lib/order-status";
import { ServiceError } from "@/lib/helpers";
import type { OrderDTO, OrderStatus, ShippingAddress, UserRole } from "@/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeOrder(doc: any): OrderDTO {
  const populatedUser =
    doc.user && typeof doc.user === "object" && doc.user.email
      ? {
          _id: String(doc.user._id),
          name: String(doc.user.name),
          email: String(doc.user.email),
        }
      : String(doc.user);

  return {
    _id: String(doc._id),
    orderNumber: doc.orderNumber,
    user: populatedUser,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    items: (doc.items ?? []).map((item: any) => ({
      product: String(item.product),
      name: item.name,
      image: item.image,
      price: Number(item.price),
      variant: item.variant || "Standard",
      quantity: Number(item.quantity),
    })),
    shippingAddress: {
      fullName: doc.shippingAddress.fullName,
      phone: doc.shippingAddress.phone,
      addressLine: doc.shippingAddress.addressLine,
      city: doc.shippingAddress.city,
      state: doc.shippingAddress.state,
      pincode: doc.shippingAddress.pincode,
    },
    subtotal: Number(doc.subtotal),
    shippingFee: Number(doc.shippingFee),
    total: Number(doc.total),
    paymentMethod: "COD",
    status: doc.status as OrderStatus,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    statusHistory: (doc.statusHistory ?? []).map((entry: any) => ({
      status: entry.status as OrderStatus,
      changedBy:
        entry.changedBy && typeof entry.changedBy === "object" && entry.changedBy._id
          ? String(entry.changedBy._id)
          : String(entry.changedBy),
      changedByName:
        entry.changedBy && typeof entry.changedBy === "object" && entry.changedBy.name
          ? String(entry.changedBy.name)
          : undefined,
      role: entry.role as UserRole,
      note: entry.note ?? "",
      changedAt: entry.changedAt
        ? new Date(entry.changedAt).toISOString()
        : new Date().toISOString(),
    })),
    deliveredAt: doc.deliveredAt ? new Date(doc.deliveredAt).toISOString() : null,
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString()
      : new Date().toISOString(),
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt).toISOString()
      : new Date().toISOString(),
  };
}

function generateOrderNumber(): string {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}${String(now.getDate()).padStart(2, "0")}`;
  const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `NC-${datePart}-${randomPart}`;
}

export async function placeOrderFromCart(
  userId: string,
  shippingAddress: ShippingAddress
): Promise<OrderDTO> {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ServiceError("Invalid user session", 401);
  }

  await connectToDatabase();

  const cart = await Cart.findOne({ user: userId }).lean();
  if (!cart || !cart.items || cart.items.length === 0) {
    throw new ServiceError("Your cart is empty", 400);
  }

  const productIds = cart.items.map((i) => i.product);
  const products = await Product.find({
    _id: { $in: productIds },
    isActive: true,
  }).lean();

  const productMap = new Map(products.map((p) => [String(p._id), p]));

  // Pre-verify availability & compute server-authoritative totals
  const orderItems: Array<{
    product: mongoose.Types.ObjectId;
    name: string;
    image: string;
    price: number;
    variant: string;
    quantity: number;
  }> = [];

  for (const cartItem of cart.items) {
    const product = productMap.get(String(cartItem.product));
    if (!product) {
      throw new ServiceError(
        "One or more products in your cart are no longer available.",
        409
      );
    }
    if (product.stock < cartItem.quantity) {
      throw new ServiceError(
        `Insufficient stock for "${product.name}". Only ${product.stock} left.`,
        409
      );
    }

    orderItems.push({
      product: new mongoose.Types.ObjectId(String(product._id)),
      name: product.name,
      image: product.images?.[0] ?? "/images/logo.svg",
      price: Number(product.price),
      variant: cartItem.variant || "Standard",
      quantity: cartItem.quantity,
    });
  }

  // Atomically decrement stock item by item; roll back if any race occurs
  const decremented: Array<{ productId: mongoose.Types.ObjectId; quantity: number }> = [];
  try {
    for (const item of orderItems) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.product,
          isActive: true,
          stock: { $gte: item.quantity },
        },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );

      if (!updated) {
        throw new ServiceError(
          `Sorry, "${item.name}" just went out of stock.`,
          409
        );
      }

      decremented.push({ productId: item.product, quantity: item.quantity });
    }
  } catch (err) {
    // Rollback any decremented stock
    await Promise.all(
      decremented.map((d) =>
        Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity } })
      )
    );
    throw err;
  }

  const subtotal = orderItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const shippingFee = calculateShippingFee(subtotal);
  const total = subtotal + shippingFee;

  try {
    const createdOrder = await Order.create({
      orderNumber: generateOrderNumber(),
      user: new mongoose.Types.ObjectId(userId),
      items: orderItems,
      shippingAddress,
      subtotal,
      shippingFee,
      total,
      paymentMethod: "COD",
      status: "PENDING",
      statusHistory: [
        {
          status: "PENDING",
          changedBy: new mongoose.Types.ObjectId(userId),
          role: "USER",
          note: "Order placed (Cash on Delivery)",
          changedAt: new Date(),
        },
      ],
    });

    await Cart.findOneAndUpdate(
      { user: userId },
      { $set: { items: [] } },
      { upsert: true }
    );

    return serializeOrder(createdOrder.toObject());
  } catch (err) {
    await Promise.all(
      decremented.map((d) =>
        Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity } })
      )
    );
    throw err;
  }
}

export async function getUserOrders(
  userId: string,
  filter: "ALL" | "ACTIVE" | "DELIVERED" | "CANCELLED" | "RETURNS" = "ALL"
): Promise<OrderDTO[]> {
  if (!mongoose.Types.ObjectId.isValid(userId)) return [];
  await connectToDatabase();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const query: Record<string, any> = { user: userId };

  switch (filter) {
    case "ACTIVE":
      query.status = { $in: ["PENDING", "CONFIRMED", "SHIPPED"] };
      break;
    case "DELIVERED":
      query.status = "DELIVERED";
      break;
    case "CANCELLED":
      query.status = { $in: ["CANCELLED", "REJECTED"] };
      break;
    case "RETURNS":
      query.status = {
        $in: ["RETURN_REQUESTED", "RETURNED", "RETURN_REJECTED"],
      };
      break;
    case "ALL":
    default:
      break;
  }

  const docs = await Order.find(query).sort({ createdAt: -1 }).lean();
  return docs.map(serializeOrder);
}

export async function getAdminOrders(params: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  await connectToDatabase();

  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(params.limit) || 12));
  const skip = (page - 1) * limit;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const query: Record<string, any> = {};
  if (params.status && params.status !== "ALL") {
    query.status = params.status;
  }

  if (params.search && params.search.trim()) {
    const term = params.search.trim();
    const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const matchingUsers = await User.find({
      $or: [{ email: regex }, { name: regex }],
    })
      .select("_id")
      .lean();
    const userIds = matchingUsers.map((u) => u._id);

    query.$or = [
      { orderNumber: regex },
      ...(userIds.length > 0 ? [{ user: { $in: userIds } }] : []),
    ];
  }

  const [docs, total] = await Promise.all([
    Order.find(query)
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(query),
  ]);

  return {
    orders: docs.map(serializeOrder),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getOrderByIdForActor(
  orderId: string,
  actor: { id: string; role: UserRole }
): Promise<OrderDTO | null> {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return null;
  }
  await connectToDatabase();

  const doc = await Order.findById(orderId)
    .populate("user", "name email")
    .populate("statusHistory.changedBy", "name")
    .lean();

  if (!doc) return null;

  const ownerId =
    doc.user && typeof doc.user === "object" && "_id" in doc.user
      ? String(doc.user._id)
      : String(doc.user);

  if (actor.role !== "ADMIN" && ownerId !== actor.id) {
    return null;
  }

  return serializeOrder(doc);
}

export async function transitionOrderStatus(params: {
  orderId: string;
  nextStatus: OrderStatus;
  actorId: string;
  actorRole: UserRole;
  note?: string;
}): Promise<OrderDTO> {
  const { orderId, nextStatus, actorId, actorRole, note } = params;

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ServiceError("Order not found", 404);
  }

  await connectToDatabase();

  const existing = await Order.findById(orderId).lean();
  if (!existing) {
    throw new ServiceError("Order not found", 404);
  }

  if (actorRole !== "ADMIN" && String(existing.user) !== actorId) {
    throw new ServiceError("Order not found", 404);
  }

  const validation = canTransitionOrder({
    currentStatus: existing.status as OrderStatus,
    nextStatus,
    role: actorRole,
    deliveredAt: existing.deliveredAt,
    note,
  });

  if (!validation.allowed) {
    throw new ServiceError(
      validation.error ?? "Invalid order status transition",
      409
    );
  }

  const now = new Date();
  const updateSet: Record<string, unknown> = {
    status: nextStatus,
  };
  if (nextStatus === "DELIVERED") {
    updateSet.deliveredAt = now;
  }

  const updated = await Order.findOneAndUpdate(
    { _id: existing._id, status: existing.status },
    {
      $set: updateSet,
      $push: {
        statusHistory: {
          status: nextStatus,
          changedBy: new mongoose.Types.ObjectId(actorId),
          role: actorRole,
          note: note?.trim() || "",
          changedAt: now,
        },
      },
    },
    { new: true }
  )
    .populate("user", "name email")
    .populate("statusHistory.changedBy", "name")
    .lean();

  if (!updated) {
    throw new ServiceError(
      "Order status changed concurrently. Please refresh and try again.",
      409
    );
  }

  // Restore stock if cancelled, rejected, or returned
  if (RESTORES_STOCK_STATUSES.includes(nextStatus)) {
    await Promise.all(
      existing.items.map((item) =>
        Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity },
        })
      )
    );
  }

  // Record revenue ledger entries per G2 rules
  if (nextStatus === "DELIVERED") {
    await RevenueEntry.findOneAndUpdate(
      { order: existing._id, type: "SALE" },
      {
        $setOnInsert: {
          order: existing._id,
          type: "SALE",
          amount: Math.abs(Number(existing.total)),
          createdAt: now,
        },
      },
      { upsert: true }
    );
  } else if (nextStatus === "RETURNED") {
    await RevenueEntry.findOneAndUpdate(
      { order: existing._id, type: "REFUND" },
      {
        $setOnInsert: {
          order: existing._id,
          type: "REFUND",
          amount: -Math.abs(Number(existing.total)),
          createdAt: now,
        },
      },
      { upsert: true }
    );
  }

  return serializeOrder(updated);
}
