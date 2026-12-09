"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteReviewAction,
  upsertReviewAction,
  type ReviewActionState,
} from "@/actions";
import type { ReviewDTO } from "@/types";

export function ReviewForm({
  productId,
  existingReview,
}: {
  productId: string;
  existingReview: ReviewDTO | null;
}) {
  const router = useRouter();
  const initialState: ReviewActionState = { success: false, message: "" };
  const [state, formAction, isPending] = useActionState(
    upsertReviewAction,
    initialState
  );

  const [rating, setRating] = useState<number>(existingReview?.rating ?? 5);
  const [comment, setComment] = useState<string>(existingReview?.comment ?? "");

  useEffect(() => {
    if (state.success) {
      router.refresh();
    }
  }, [state.success, router]);

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {existingReview ? "Edit Your Verified Review" : "Write a Verified Review"}
        </h3>
        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
          Verified Buyer
        </span>
      </div>

      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating} />

      <div>
        <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          Your Rating
        </span>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`Rate ${value} star${value > 1 ? "s" : ""}`}
              className="p-1 rounded-md hover:scale-110 transition-transform"
            >
              <Star
                className={`h-6 w-6 ${
                  value <= rating
                    ? "fill-amber-400 text-amber-400"
                    : "fill-slate-200 text-slate-300 dark:fill-slate-700 dark:text-slate-600"
                }`}
              />
            </button>
          ))}
          <span className="ml-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
            {rating} / 5
          </span>
        </div>
        {state.fieldErrors?.rating && (
          <p role="alert" className="mt-1 text-xs text-rose-600">
            {state.fieldErrors.rating[0]}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="review-comment"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
        >
          Your Review
        </label>
        <textarea
          id="review-comment"
          name="comment"
          rows={3}
          required
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          aria-describedby={
            state.fieldErrors?.comment ? "review-comment-error" : undefined
          }
          placeholder="Share how this product performs in everyday use..."
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        {state.fieldErrors?.comment && (
          <p
            id="review-comment-error"
            role="alert"
            className="mt-1 text-xs text-rose-600"
          >
            {state.fieldErrors.comment[0]}
          </p>
        )}
      </div>

      {state.message && (
        <p
          role="alert"
          className={`rounded-lg px-3 py-2 text-sm font-medium ${
            state.success
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "bg-rose-50 text-rose-700 border border-rose-200"
          }`}
        >
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
      >
        {isPending
          ? "Saving..."
          : existingReview
          ? "Update Review"
          : "Submit Review"}
      </button>
    </form>
  );
}

export function DeleteReviewButton({ reviewId }: { reviewId: string }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteReviewAction(reviewId);
      if (res.success) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      aria-label="Delete review"
      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60 disabled:opacity-50"
    >
      <Trash2 className="h-3.5 w-3.5" />
      {isPending ? "Deleting..." : "Delete"}
    </button>
  );
}
