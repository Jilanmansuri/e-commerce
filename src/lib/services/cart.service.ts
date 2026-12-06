import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { Cart, Product } from "@/models";
import type { CartItemDTO } from "@/types";

export interface CartItemInput {
  productId: string;
  variant: string;
  quantity: number;
}

async function resolveValidCartItems(
  rawItems: Array<{ productId: string; variant: string; quantity: number }>
): Promise<{
  dbItems: Array<{ product: mongoose.Types.ObjectId; variant: string; quantity: number }>;
  dtoItems: CartItemDTO[];
}> {
  const validIds = Array.from(
    new Set(
      rawItems
        .map((i) => i.productId)
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
    )
  );

  if (validIds.length === 0) {
    return { dbItems: [], dtoItems: [] };
  }

  const products = await Product.find({
    _id: { $in: validIds },
    isActive: true,
    stock: { $gt: 0 },
  }).lean();

  const productMap = new Map(products.map((p) => [String(p._id), p]));

  // Deduplicate by (productId, variant) and sum quantities capped at stock
  const mergedMap = new Map<
    string,
    { productId: string; variant: string; quantity: number }
  >();

  for (const item of rawItems) {
    const product = productMap.get(item.productId);
    if (!product) continue;

    const variant = (item.variant || "Standard").trim() || "Standard";
    const key = `${item.productId}::${variant}`;
    const existing = mergedMap.get(key);
    const desiredQty = (existing ? existing.quantity : 0) + Math.max(1, item.quantity);
    const cappedQty = Math.min(desiredQty, Number(product.stock));

    if (cappedQty >= 1) {
      mergedMap.set(key, {
        productId: item.productId,
        variant,
        quantity: cappedQty,
      });
    }
  }

  const dbItems: Array<{
    product: mongoose.Types.ObjectId;
    variant: string;
    quantity: number;
  }> = [];
  const dtoItems: CartItemDTO[] = [];

  for (const entry of mergedMap.values()) {
    const product = productMap.get(entry.productId);
    if (!product) continue;

    dbItems.push({
      product: new mongoose.Types.ObjectId(entry.productId),
      variant: entry.variant,
      quantity: entry.quantity,
    });

    dtoItems.push({
      productId: entry.productId,
      name: product.name,
      price: Number(product.price),
      image: product.images?.[0] ?? "/images/logo.svg",
      variant: entry.variant,
      quantity: entry.quantity,
      stock: Number(product.stock),
    });
  }

  return { dbItems, dtoItems };
}

export async function getUserCart(userId: string): Promise<CartItemDTO[]> {
  if (!mongoose.Types.ObjectId.isValid(userId)) return [];
  await connectToDatabase();

  const cart = await Cart.findOne({ user: userId }).lean();
  if (!cart || !cart.items || cart.items.length === 0) {
    return [];
  }

  const rawItems = cart.items.map((item) => ({
    productId: String(item.product),
    variant: item.variant || "Standard",
    quantity: item.quantity,
  }));

  const { dbItems, dtoItems } = await resolveValidCartItems(rawItems);

  // Persist cleanup if invalid/out-of-stock products were dropped
  if (dbItems.length !== cart.items.length) {
    await Cart.findOneAndUpdate(
      { user: userId },
      { $set: { items: dbItems } },
      { upsert: true }
    );
  }

  return dtoItems;
}

export async function mergeUserCart(
  userId: string,
  incomingItems: CartItemInput[]
): Promise<CartItemDTO[]> {
  if (!mongoose.Types.ObjectId.isValid(userId)) return [];
  await connectToDatabase();

  const existingCart = await Cart.findOne({ user: userId }).lean();
  const existingRaw = (existingCart?.items ?? []).map((item) => ({
    productId: String(item.product),
    variant: item.variant || "Standard",
    quantity: item.quantity,
  }));

  const combinedRaw = [...existingRaw, ...incomingItems];
  const { dbItems, dtoItems } = await resolveValidCartItems(combinedRaw);

  await Cart.findOneAndUpdate(
    { user: userId },
    { $set: { items: dbItems } },
    { upsert: true, new: true }
  );

  return dtoItems;
}

export async function replaceUserCart(
  userId: string,
  items: CartItemInput[]
): Promise<CartItemDTO[]> {
  if (!mongoose.Types.ObjectId.isValid(userId)) return [];
  await connectToDatabase();

  const { dbItems, dtoItems } = await resolveValidCartItems(items);

  await Cart.findOneAndUpdate(
    { user: userId },
    { $set: { items: dbItems } },
    { upsert: true, new: true }
  );

  return dtoItems;
}

export async function clearUserCart(userId: string): Promise<void> {
  if (!mongoose.Types.ObjectId.isValid(userId)) return;
  await connectToDatabase();
  await Cart.findOneAndUpdate(
    { user: userId },
    { $set: { items: [] } },
    { upsert: true }
  );
}
