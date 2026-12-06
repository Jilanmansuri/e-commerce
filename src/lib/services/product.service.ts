import mongoose from "mongoose";
import { cacheLife, cacheTag } from "next/cache";
import { connectToDatabase } from "@/lib/mongodb";
import { Product, Order } from "@/models";
import { ServiceError } from "@/lib/helpers";
import { slugify } from "@/lib/order-status";
import type { ProductDTO } from "@/types";
import type { ProductApiInput } from "@/lib/validations";

export { ServiceError };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeProduct(doc: any): ProductDTO {
  return {
    _id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    price: Number(doc.price),
    stock: Number(doc.stock),
    category: doc.category,
    subCategory: doc.subCategory,
    brand: doc.brand,
    images: Array.isArray(doc.images) ? doc.images : [],
    variants:
      Array.isArray(doc.variants) && doc.variants.length > 0
        ? doc.variants
        : ["Standard"],
    rating: Number(doc.rating ?? 0),
    numReviews: Number(doc.numReviews ?? 0),
    isFeatured: Boolean(doc.isFeatured),
    isActive: Boolean(doc.isActive),
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString()
      : new Date().toISOString(),
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt).toISOString()
      : new Date().toISOString(),
  };
}

export interface ProductQueryFilters {
  search?: string;
  category?: string;
  subCategory?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  page?: number;
  limit?: number;
  includeInactive?: boolean;
}

export async function listProducts(filters: ProductQueryFilters = {}) {
  await connectToDatabase();

  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(filters.limit) || 12));
  const skip = (page - 1) * limit;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const query: Record<string, any> = {};

  if (!filters.includeInactive) {
    query.isActive = true;
  }

  if (filters.category && filters.category.trim()) {
    query.category = filters.category.trim().toLowerCase();
  }

  if (filters.subCategory && filters.subCategory.trim()) {
    query.subCategory = filters.subCategory.trim().toLowerCase();
  }

  if (filters.brand && filters.brand.trim()) {
    query.brand = new RegExp(`^${escapeRegex(filters.brand.trim())}$`, "i");
  }

  if (
    typeof filters.minPrice === "number" ||
    typeof filters.maxPrice === "number"
  ) {
    query.price = {};
    if (typeof filters.minPrice === "number" && !Number.isNaN(filters.minPrice)) {
      query.price.$gte = filters.minPrice;
    }
    if (typeof filters.maxPrice === "number" && !Number.isNaN(filters.maxPrice)) {
      query.price.$lte = filters.maxPrice;
    }
    if (Object.keys(query.price).length === 0) {
      delete query.price;
    }
  }

  if (filters.search && filters.search.trim()) {
    const regex = new RegExp(escapeRegex(filters.search.trim()), "i");
    query.$or = [
      { name: regex },
      { description: regex },
      { brand: regex },
      { category: regex },
      { subCategory: regex },
    ];
  }

  let sortOption: Record<string, 1 | -1> = { createdAt: -1 };
  switch (filters.sort) {
    case "price_asc":
      sortOption = { price: 1, createdAt: -1 };
      break;
    case "price_desc":
      sortOption = { price: -1, createdAt: -1 };
      break;
    case "rating":
      sortOption = { rating: -1, numReviews: -1 };
      break;
    case "newest":
    default:
      sortOption = { createdAt: -1 };
      break;
  }

  const [docs, total] = await Promise.all([
    Product.find(query).sort(sortOption).skip(skip).limit(limit).lean(),
    Product.countDocuments(query),
  ]);

  return {
    products: docs.map(serializeProduct),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getCachedProducts(filters: ProductQueryFilters = {}) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("products");
  return listProducts(filters);
}

export async function getCachedHomeCatalog() {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  await connectToDatabase();

  const [featuredDocs, newArrivalDocs, categoriesAgg] = await Promise.all([
    Product.find({ isActive: true, isFeatured: true })
      .sort({ rating: -1, createdAt: -1 })
      .limit(8)
      .lean(),
    Product.find({ isActive: true }).sort({ createdAt: -1 }).limit(8).lean(),
    Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
          subCategories: { $addToSet: "$subCategory" },
          sampleImage: { $first: { $arrayElemAt: ["$images", 0] } },
        },
      },
      { $sort: { count: -1, _id: 1 } },
    ]),
  ]);

  return {
    featured: featuredDocs.map(serializeProduct),
    newArrivals: newArrivalDocs.map(serializeProduct),
    categories: categoriesAgg.map((c) => ({
      name: String(c._id),
      count: Number(c.count),
      subCategories: (c.subCategories as string[]).sort(),
      image: String(c.sampleImage || "/images/logo.svg"),
    })),
  };
}

export async function getCachedFilterMetadata() {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("products");

  await connectToDatabase();

  const [categoryAgg, brandsAgg] = await Promise.all([
    Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
          subCategories: { $addToSet: "$subCategory" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Product.distinct("brand", { isActive: true }),
  ]);

  return {
    categories: categoryAgg.map((c) => ({
      name: String(c._id),
      count: Number(c.count),
      subCategories: (c.subCategories as string[]).sort(),
    })),
    brands: (brandsAgg as string[]).filter(Boolean).sort(),
  };
}

export async function getProductById(
  id: string,
  includeInactive = false
): Promise<ProductDTO | null> {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return null;
  }
  await connectToDatabase();
  const query: Record<string, unknown> = { _id: id };
  if (!includeInactive) {
    query.isActive = true;
  }
  const doc = await Product.findOne(query).lean();
  return doc ? serializeProduct(doc) : null;
}

export async function getCachedProductById(id: string): Promise<ProductDTO | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("products", `product-${id}`);
  return getProductById(id, false);
}

export async function getCachedRelatedProducts(
  productId: string,
  category: string
): Promise<ProductDTO[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("products");

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return [];
  }

  await connectToDatabase();
  const docs = await Product.find({
    _id: { $ne: new mongoose.Types.ObjectId(productId) },
    category: category.toLowerCase(),
    isActive: true,
  })
    .sort({ rating: -1, createdAt: -1 })
    .limit(4)
    .lean();

  return docs.map(serializeProduct);
}

export async function getStaticProductIds(): Promise<string[]> {
  try {
    await connectToDatabase();
    const docs = await Product.find({ isActive: true })
      .sort({ isFeatured: -1, rating: -1 })
      .limit(12)
      .select("_id")
      .lean();
    return docs.map((d) => String(d._id));
  } catch {
    return [];
  }
}

export async function getStaticCategorySlugs(): Promise<string[][]> {
  try {
    await connectToDatabase();
    const rows = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: { category: "$category", subCategory: "$subCategory" },
        },
      },
    ]);
    const slugs: string[][] = [];
    const seenCategories = new Set<string>();
    for (const row of rows) {
      const cat = String(row._id.category);
      const sub = String(row._id.subCategory);
      if (!seenCategories.has(cat)) {
        seenCategories.add(cat);
        slugs.push([cat]);
      }
      if (sub) {
        slugs.push([cat, sub]);
      }
    }
    return slugs;
  } catch {
    return [];
  }
}

export async function getProductsByIds(ids: string[]): Promise<ProductDTO[]> {
  const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
  if (validIds.length === 0) return [];
  await connectToDatabase();
  const docs = await Product.find({
    _id: { $in: validIds },
    isActive: true,
  }).lean();
  return docs.map(serializeProduct);
}

export async function createProduct(input: ProductApiInput): Promise<ProductDTO> {
  await connectToDatabase();

  const baseSlug = slugify(input.name) || "product";
  let uniqueSlug = baseSlug;
  const existing = await Product.findOne({ slug: uniqueSlug }).select("_id").lean();
  if (existing) {
    uniqueSlug = `${baseSlug}-${Date.now().toString(36)}`;
  }

  const created = await Product.create({
    ...input,
    slug: uniqueSlug,
    category: input.category.trim().toLowerCase(),
    subCategory: input.subCategory.trim().toLowerCase(),
    brand: input.brand.trim(),
    variants:
      input.variants && input.variants.length > 0 ? input.variants : ["Standard"],
  });

  return serializeProduct(created.toObject());
}

export async function updateProduct(
  id: string,
  input: Partial<ProductApiInput>
): Promise<ProductDTO | null> {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return null;
  }
  await connectToDatabase();

  const updateData: Record<string, unknown> = { ...input };
  if (input.category) {
    updateData.category = input.category.trim().toLowerCase();
  }
  if (input.subCategory) {
    updateData.subCategory = input.subCategory.trim().toLowerCase();
  }
  if (input.brand) {
    updateData.brand = input.brand.trim();
  }
  if (input.name) {
    const baseSlug = slugify(input.name) || "product";
    const conflict = await Product.findOne({
      slug: baseSlug,
      _id: { $ne: id },
    })
      .select("_id")
      .lean();
    updateData.slug = conflict ? `${baseSlug}-${id.slice(-4)}` : baseSlug;
  }

  const updated = await Product.findByIdAndUpdate(
    id,
    { $set: updateData },
    { new: true, runValidators: true }
  ).lean();

  return updated ? serializeProduct(updated) : null;
}

export async function deleteProduct(id: string): Promise<{
  deleted: boolean;
  softDeleted: boolean;
}> {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ServiceError("Invalid product ID", 400);
  }
  await connectToDatabase();

  const existing = await Product.findById(id).select("_id").lean();
  if (!existing) {
    throw new ServiceError("Product not found", 404);
  }

  const hasOrders = await Order.exists({ "items.product": id });
  if (hasOrders) {
    await Product.findByIdAndUpdate(id, { $set: { isActive: false } });
    return { deleted: true, softDeleted: true };
  }

  await Product.findByIdAndDelete(id);
  return { deleted: true, softDeleted: false };
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
