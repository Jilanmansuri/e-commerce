import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { Order, Product, Review } from "@/models";
import { ServiceError } from "@/lib/helpers";
import type { ReviewDTO, UserRole } from "@/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeReview(doc: any): ReviewDTO {
  const userObj =
    doc.user && typeof doc.user === "object" && doc.user.name
      ? {
          _id: String(doc.user._id),
          name: String(doc.user.name),
          image: doc.user.image ? String(doc.user.image) : undefined,
        }
      : String(doc.user);

  const productObj =
    doc.product && typeof doc.product === "object" && doc.product.name
      ? {
          _id: String(doc.product._id),
          name: String(doc.product.name),
          images: Array.isArray(doc.product.images) ? doc.product.images : [],
        }
      : String(doc.product);

  return {
    _id: String(doc._id),
    product: productObj,
    user: userObj,
    rating: Number(doc.rating),
    comment: doc.comment,
    verifiedPurchase: true,
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString()
      : new Date().toISOString(),
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt).toISOString()
      : new Date().toISOString(),
  };
}

export async function recalculateProductRating(productId: string) {
  await connectToDatabase();
  const objId = new mongoose.Types.ObjectId(productId);
  const stats = await Review.aggregate([
    { $match: { product: objId } },
    {
      $group: {
        _id: "$product",
        avgRating: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  const rating = stats.length > 0 ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const numReviews = stats.length > 0 ? Number(stats[0].count) : 0;

  await Product.findByIdAndUpdate(productId, {
    $set: { rating, numReviews },
  });
}

export async function getProductReviews(productId: string): Promise<ReviewDTO[]> {
  if (!mongoose.Types.ObjectId.isValid(productId)) return [];
  await connectToDatabase();

  const docs = await Review.find({ product: productId })
    .populate("user", "name image")
    .sort({ createdAt: -1 })
    .lean();

  return docs.map(serializeReview);
}

export async function getUserReviewEligibility(
  userId: string,
  productId: string
): Promise<{
  canReview: boolean;
  existingReview: ReviewDTO | null;
}> {
  if (
    !mongoose.Types.ObjectId.isValid(userId) ||
    !mongoose.Types.ObjectId.isValid(productId)
  ) {
    return { canReview: false, existingReview: null };
  }

  await connectToDatabase();

  const [deliveredOrder, existingReviewDoc] = await Promise.all([
    Order.exists({
      user: userId,
      status: "DELIVERED",
      "items.product": productId,
    }),
    Review.findOne({ product: productId, user: userId })
      .populate("user", "name image")
      .lean(),
  ]);

  return {
    canReview: Boolean(deliveredOrder),
    existingReview: existingReviewDoc ? serializeReview(existingReviewDoc) : null,
  };
}

export async function upsertReview(params: {
  userId: string;
  productId: string;
  rating: number;
  comment: string;
}): Promise<ReviewDTO> {
  const { userId, productId, rating, comment } = params;

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ServiceError("Product not found", 404);
  }
  await connectToDatabase();

  const productExists = await Product.exists({ _id: productId, isActive: true });
  if (!productExists) {
    throw new ServiceError("Product not found", 404);
  }

  const hasDeliveredOrder = await Order.exists({
    user: userId,
    status: "DELIVERED",
    "items.product": productId,
  });

  if (!hasDeliveredOrder) {
    throw new ServiceError(
      "Only customers with a delivered order for this product can leave a review.",
      403
    );
  }

  const reviewDoc = await Review.findOneAndUpdate(
    { product: productId, user: userId },
    {
      $set: {
        rating,
        comment: comment.trim(),
      },
    },
    { upsert: true, new: true, runValidators: true }
  )
    .populate("user", "name image")
    .lean();

  await recalculateProductRating(productId);
  return serializeReview(reviewDoc);
}

export async function deleteReview(params: {
  reviewId: string;
  actorId: string;
  actorRole: UserRole;
}): Promise<{ productId: string }> {
  const { reviewId, actorId, actorRole } = params;
  if (!mongoose.Types.ObjectId.isValid(reviewId)) {
    throw new ServiceError("Review not found", 404);
  }

  await connectToDatabase();
  const review = await Review.findById(reviewId).lean();
  if (!review) {
    throw new ServiceError("Review not found", 404);
  }

  if (actorRole !== "ADMIN" && String(review.user) !== actorId) {
    throw new ServiceError("You can only delete your own review.", 403);
  }

  const productId = String(review.product);
  await Review.findByIdAndDelete(reviewId);
  await recalculateProductRating(productId);

  return { productId };
}

export async function getAllReviewsForAdmin(): Promise<ReviewDTO[]> {
  await connectToDatabase();
  const docs = await Review.find()
    .populate("user", "name email image")
    .populate("product", "name images")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return docs.map(serializeReview);
}
