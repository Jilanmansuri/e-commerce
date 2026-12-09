import Link from "next/link";
import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/helpers";
import { formatDate } from "@/lib/order-status";
import { getAllReviewsForAdmin } from "@/lib/services/review.service";
import { StarRating } from "@/components/store/StoreShell";
import { DeleteReviewButton } from "@/components/store/ReviewClient";

export const metadata: Metadata = {
  title: "Admin Reviews",
};

export default async function AdminReviewsPage() {
  await requireAdminPage();
  const reviews = await getAllReviewsForAdmin();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
          Customer Reviews Moderation
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Deleting a review automatically recalculates the product&apos;s average
          rating.
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No customer reviews submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => {
            const productObj =
              typeof review.product === "object"
                ? review.product
                : { _id: review.product, name: "Product" };
            const userObj =
              typeof review.user === "object"
                ? review.user
                : { _id: review.user, name: "Customer" };

            return (
              <div
                key={review._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col sm:flex-row sm:items-start justify-between gap-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/products/${productObj._id}`}
                      className="text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      {productObj.name}
                    </Link>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      by {userObj.name}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      {formatDate(review.createdAt)}
                    </span>
                  </div>
                  <StarRating rating={review.rating} />
                  <p className="text-sm text-slate-700 dark:text-slate-300 pt-1">
                    {review.comment}
                  </p>
                </div>

                <DeleteReviewButton reviewId={review._id} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
