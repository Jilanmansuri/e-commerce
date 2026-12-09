import { connection } from "next/server";
import { CheckCircle2, MessageSquare } from "lucide-react";
import { getCurrentUser } from "@/lib/helpers";
import {
  getProductReviews,
  getUserReviewEligibility,
} from "@/lib/services/review.service";
import { formatDate } from "@/lib/order-status";
import { StarRating } from "@/components/store/StoreShell";
import { DeleteReviewButton, ReviewForm } from "@/components/store/ReviewClient";

export async function ReviewsSection({ productId }: { productId: string }) {
  await connection();
  const [reviews, currentUser] = await Promise.all([
    getProductReviews(productId),
    getCurrentUser(),
  ]);

  const eligibility = currentUser
    ? await getUserReviewEligibility(currentUser.id, productId)
    : { canReview: false, existingReview: null };

  const average =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : 0;

  return (
    <section className="space-y-6" aria-labelledby="reviews-heading">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 id="reviews-heading" className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Customer Reviews
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Verified reviews from customers who received this product.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <StarRating rating={average} count={reviews.length} size="md" />
        </div>
      </div>

      {currentUser ? (
        eligibility.canReview ? (
          <ReviewForm
            productId={productId}
            existingReview={eligibility.existingReview}
          />
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            Only customers with a <strong>delivered order</strong> for this product
            can write a review.
          </div>
        )
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Please sign in with a verified purchase to write a review.
        </div>
      )}

      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <MessageSquare className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
          <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            No reviews yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Be the first verified buyer to review this product.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => {
            const reviewerName =
              typeof review.user === "object" ? review.user.name : "Customer";
            const reviewerId =
              typeof review.user === "object" ? review.user._id : review.user;
            const canDelete =
              currentUser &&
              (currentUser.role === "ADMIN" || currentUser.id === reviewerId);

            return (
              <article
                key={review._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {reviewerName}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Verified Purchase
                      </span>
                    </div>
                    <div className="mt-1">
                      <StarRating rating={review.rating} />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      {formatDate(review.createdAt)}
                    </span>
                    {canDelete && <DeleteReviewButton reviewId={review._id} />}
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {review.comment}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
