"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle,
  Lock,
  PencilSimple,
  Star,
  Trash,
} from "@phosphor-icons/react";
import { useStore } from "@/context/StoreContext";
import { computeRatingSummary } from "@/lib/reviews";
import type { ProductRatingSummary } from "@/lib/types";
import type { PublicProductReview } from "@/app/api/reviews/route";
import { StarRatingDisplay, StarRatingInput } from "./StarRating";

type SortMode = "recent" | "highest" | "lowest" | "verified";

export function ProductReviewsSection({
  productSlug,
  productName,
  initialRatingSummary,
  onSummaryChange,
}: {
  productSlug: string;
  productName: string;
  initialRatingSummary?: ProductRatingSummary;
  onSummaryChange?: (summary: ProductRatingSummary) => void;
}) {
  const { profile, authLoading } = useStore();
  const onSummaryChangeRef = useRef(onSummaryChange);
  useEffect(() => {
    onSummaryChangeRef.current = onSummaryChange;
  }, [onSummaryChange]);

  const [reviews, setReviews] = useState<PublicProductReview[]>([]);
  const [summary, setSummary] = useState<Required<ProductRatingSummary>>(() => ({
    averageRating: initialRatingSummary?.averageRating ?? 0,
    reviewCount: initialRatingSummary?.reviewCount ?? 0,
    verifiedCount: initialRatingSummary?.verifiedCount ?? 0,
    distribution: initialRatingSummary?.distribution ?? {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    },
  }));
  const fetchKey = `${productSlug}:${profile?.id ?? "guest"}`;
  const [loadedForKey, setLoadedForKey] = useState<string | null>(null);
  const loading = loadedForKey !== fetchKey;
  const [hasVerifiedPurchase, setHasVerifiedPurchase] = useState(false);

  // Filters
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>("recent");

  // Composer form
  const ownReview = useMemo(
    () => reviews.find((r) => r.isOwnReview) || null,
    [reviews]
  );
  const [isEditingOwn, setIsEditingOwn] = useState(false);
  const [ratingInput, setRatingInput] = useState(5);
  const [bodyInput, setBodyInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [guestPromptMsg, setGuestPromptMsg] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/reviews?slug=${encodeURIComponent(productSlug)}`,
          { cache: "no-store" }
        );
        if (!cancelled && res.ok) {
          const json = (await res.json()) as {
            reviews?: PublicProductReview[];
            summary?: Required<ProductRatingSummary>;
            hasVerifiedPurchase?: boolean;
          };
          const list = json.reviews || [];
          setReviews(list);
          if (json.summary) {
            setSummary(json.summary);
            onSummaryChangeRef.current?.(json.summary);
          }
          setHasVerifiedPurchase(Boolean(json.hasVerifiedPurchase));
          const mine = list.find((r) => r.isOwnReview);
          if (mine) {
            setRatingInput(mine.rating);
            setBodyInput(mine.body);
          }
        }
      } finally {
        if (!cancelled) setLoadedForKey(fetchKey);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [productSlug, fetchKey]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      setGuestPromptMsg("Please sign in to post your rating and review.");
      return;
    }
    if (ratingInput < 1 || ratingInput > 5) {
      setFeedback({ type: "error", text: "Please click a star rating from 1 to 5." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlug,
          rating: ratingInput,
          body: bodyInput.trim(),
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        review?: PublicProductReview;
        summary?: Required<ProductRatingSummary>;
      };
      if (!res.ok || !json.review) {
        setFeedback({
          type: "error",
          text: json.error || "Could not submit your review.",
        });
        return;
      }

      const saved = json.review;
      setReviews((prev) => {
        const idx = prev.findIndex((r) => r.isOwnReview || r.id === saved.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = saved;
          return next;
        }
        return [saved, ...prev];
      });
      if (json.summary) {
        setSummary(json.summary);
        onSummaryChange?.(json.summary);
      }
      setIsEditingOwn(false);
      setFeedback({
        type: "success",
        text: ownReview
          ? "Your rating and review have been updated."
          : "Thank you for reviewing this Nohara piece.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while posting review. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteOwn = async () => {
    if (!ownReview) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(ownReview.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setFeedback({ type: "error", text: j.error || "Could not delete review." });
        return;
      }

      const remaining = reviews.filter((r) => r.id !== ownReview.id);
      setReviews(remaining);
      const nextSummary = computeRatingSummary(
        remaining.filter((r) => r.isApproved)
      );
      setSummary(nextSummary);
      onSummaryChange?.(nextSummary);
      setIsEditingOwn(false);
      setRatingInput(5);
      setBodyInput("");
      setFeedback({ type: "success", text: "Your review was removed." });
    } finally {
      setDeleting(false);
    }
  };

  const displayedReviews = useMemo(() => {
    const base = starFilter
      ? reviews.filter((r) => r.rating === starFilter)
      : [...reviews];

    base.sort((a, b) => {
      if (sortMode === "highest") {
        return b.rating - a.rating || b.createdAt.localeCompare(a.createdAt);
      }
      if (sortMode === "lowest") {
        return a.rating - b.rating || b.createdAt.localeCompare(a.createdAt);
      }
      if (sortMode === "verified") {
        if (a.isVerifiedPurchase !== b.isVerifiedPurchase) {
          return a.isVerifiedPurchase ? -1 : 1;
        }
      }
      return b.createdAt.localeCompare(a.createdAt);
    });

    return base;
  }, [reviews, starFilter, sortMode]);

  const loginRedirectUrl = `/login?next=${encodeURIComponent(
    `/products/${productSlug}#customer-reviews`
  )}`;

  const showComposerForm = Boolean(profile) && (!ownReview || isEditingOwn);

  return (
    <section
      id="customer-reviews"
      aria-labelledby="reviews-heading"
      className="mt-14 sm:mt-20 scroll-mt-24"
    >
      <div className="h-px w-full bg-[#E8E2D9] mb-8 sm:mb-10" aria-hidden="true" />

      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <span className="caption-5 sm:caption-4 tracking-[0.2em] uppercase text-[#42050A]">
            CUSTOMER RATINGS & REVIEWS
          </span>
          <h2
            id="reviews-heading"
            className="font-editorial heading-4 sm:heading-3 text-[#141211] mt-1"
          >
            Reviews for {productName}
          </h2>
        </div>
        {summary.reviewCount > 0 && (
          <p className="text-xs sm:text-sm text-[#5C554F] font-numeric">
            <strong className="text-[#42050A]">
              {summary.averageRating.toFixed(1)}
            </strong>{" "}
            out of 5 · {summary.reviewCount}{" "}
            {summary.reviewCount === 1 ? "review" : "reviews"}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Column: Rating Summary Breakdown + Click-to-Rate Composer */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Score & 5-star bars */}
          <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-numeric text-3xl sm:text-4xl font-semibold text-[#141211]">
                    {summary.reviewCount > 0
                      ? summary.averageRating.toFixed(1)
                      : "0.0"}
                  </span>
                  <span className="text-sm font-numeric text-[#827A73]">/ 5</span>
                </div>
                <StarRatingDisplay
                  rating={summary.averageRating}
                  size={16}
                  className="mt-1"
                />
                <p className="text-xs text-[#5C554F] mt-1.5">
                  {summary.reviewCount === 0
                    ? "No ratings submitted yet"
                    : `${summary.reviewCount} ${
                        summary.reviewCount === 1 ? "rating" : "ratings"
                      } · ${summary.verifiedCount} verified buyers`}
                </p>
              </div>
              {starFilter !== null && (
                <button
                  type="button"
                  onClick={() => setStarFilter(null)}
                  className="text-xs font-medium text-[#42050A] underline cursor-pointer shrink-0"
                >
                  Show all ({summary.reviewCount})
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-2 border-t border-[#E6DDD1]">
              {([5, 4, 3, 2, 1] as const).map((starLevel) => {
                const count = summary.distribution[starLevel] ?? 0;
                const pct =
                  summary.reviewCount > 0
                    ? Math.round((count / summary.reviewCount) * 100)
                    : 0;
                const active = starFilter === starLevel;
                return (
                  <button
                    key={starLevel}
                    type="button"
                    disabled={count === 0 && !active}
                    onClick={() => setStarFilter(active ? null : starLevel)}
                    className={`w-full flex items-center gap-2.5 text-xs rounded-md px-1.5 py-0.5 transition-colors cursor-pointer disabled:cursor-default ${
                      active ? "bg-[#EFE6D8]" : "hover:bg-[#FFFFFF]/70"
                    }`}
                  >
                    <span className="inline-flex items-center gap-0.5 w-8 shrink-0 font-numeric font-medium text-[#141211]">
                      <span>{starLevel}</span>
                      <Star
                        size={11}
                        weight="fill"
                        className="text-[#C58B2B]"
                        aria-hidden="true"
                      />
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-[#E8E2D9] overflow-hidden">
                      <div
                        style={{ width: `${count > 0 ? Math.max(4, pct) : 0}%` }}
                        className="h-full rounded-full bg-[#42050A] transition-all"
                      />
                    </div>
                    <span className="w-12 text-right font-numeric text-[11px] text-[#5C554F] shrink-0">
                      {count} ({pct}%)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Click-to-Rate & Post Review Box */}
          <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1] flex flex-col gap-4">
            {authLoading ? (
              <p className="text-xs text-[#5C554F]">
                Checking account status...
              </p>
            ) : !profile ? (
              <div className="flex flex-col gap-3">
                <div>
                  <h3 className="font-editorial heading-5 text-[#141211]">
                    Rate & Review This Piece
                  </h3>
                  <p className="text-xs text-[#5C554F] mt-1">
                    Only signed-in Nohara customers can rate and share reviews.
                  </p>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#5C554F] mb-1">
                    Click stars to rate
                  </p>
                  <StarRatingInput
                    value={0}
                    onChange={() => {}}
                    onBlockedClick={(attempted) =>
                      setGuestPromptMsg(
                        `Sign in to submit your ${attempted}-star rating for ${productName}.`
                      )
                    }
                  />
                </div>

                {guestPromptMsg && (
                  <p className="text-xs text-[#42050A] bg-[#FAF7F2] border border-[#E6DDD1] rounded-lg p-2.5">
                    {guestPromptMsg}
                  </p>
                )}

                <Link
                  href={loginRedirectUrl}
                  className="btn-main button-sm w-full justify-center"
                >
                  <Lock size={14} weight="bold" aria-hidden="true" />
                  <span>Sign in to rate & post review</span>
                </Link>
              </div>
            ) : ownReview && !isEditingOwn ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[#2F5D3A] font-medium">
                      Your Submitted Review
                    </span>
                    <div className="mt-1">
                      <StarRatingDisplay rating={ownReview.rating} size={16} />
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRatingInput(ownReview.rating);
                        setBodyInput(ownReview.body);
                        setIsEditingOwn(true);
                        setFeedback(null);
                      }}
                      className="btn-secondary button-xsm !py-1 !px-2.5"
                    >
                      <PencilSimple size={13} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleDeleteOwn}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E8BFC2] bg-[#FBECEC] text-[#8B1A22] text-xs font-medium cursor-pointer disabled:opacity-50"
                    >
                      <Trash size={13} />
                      <span>{deleting ? "..." : "Delete"}</span>
                    </button>
                  </div>
                </div>
                {ownReview.title && (
                  <p className="text-sm font-semibold text-[#141211]">
                    {ownReview.title}
                  </p>
                )}
                {ownReview.body && (
                  <p className="text-xs text-[#5C554F] whitespace-pre-line">
                    {ownReview.body}
                  </p>
                )}
                {!ownReview.isApproved && (
                  <p className="text-[11px] text-[#8B1A22] bg-[#FBECEC]/70 px-2.5 py-1.5 rounded">
                    Hidden from public storefront by moderator.
                  </p>
                )}
              </div>
            ) : showComposerForm ? (
              <form onSubmit={handleSubmitReview} className="flex flex-col gap-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-editorial heading-5 text-[#141211]">
                      {ownReview ? "Edit Your Review" : "Rate & Write a Review"}
                    </h3>
                    <p className="text-[11px] text-[#5C554F] mt-0.5">
                      Posting as{" "}
                      <strong className="text-[#141211]">
                        {profile.fullName || profile.email}
                      </strong>
                      {hasVerifiedPurchase && (
                        <span className="inline-flex items-center gap-1 ml-1.5 text-[#2F5D3A] font-medium">
                          · <CheckCircle size={12} weight="fill" /> Verified Buyer
                        </span>
                      )}
                    </p>
                  </div>
                  {isEditingOwn && (
                    <button
                      type="button"
                      onClick={() => setIsEditingOwn(false)}
                      className="text-xs text-[#5C554F] underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#141211] mb-1">
                    Your Rating *
                  </label>
                  <StarRatingInput
                    value={ratingInput}
                    onChange={setRatingInput}
                    disabled={submitting}
                  />
                </div>

                <div>
                  <label
                    htmlFor="review-body"
                    className="block text-xs font-medium text-[#141211] mb-1"
                  >
                    Your Review
                  </label>
                  <textarea
                    id="review-body"
                    rows={3}
                    maxLength={2000}
                    value={bodyInput}
                    onChange={(e) => setBodyInput(e.target.value)}
                    placeholder="Tell us about the fit, fabric feel, and how you styled it..."
                    className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FAF7F2]/40 text-sm focus:bg-[#FFFFFF] focus-ring"
                  />
                </div>

                {feedback && (
                  <p
                    className={`text-xs rounded-lg p-2.5 border ${
                      feedback.type === "error"
                        ? "bg-[#FBECEC] border-[#E8BFC2] text-[#8B1A22]"
                        : "bg-[#E7F2E8] border-[#BBD6BF] text-[#2F5D3A]"
                    }`}
                  >
                    {feedback.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-main button-sm w-full justify-center disabled:opacity-55"
                >
                  {submitting
                    ? "Saving review..."
                    : ownReview
                      ? "Update rating & review"
                      : "Post rating & review"}
                </button>
              </form>
            ) : null}

            {feedback && ownReview && !isEditingOwn && (
              <p
                className={`text-xs rounded-lg p-2.5 border ${
                  feedback.type === "error"
                    ? "bg-[#FBECEC] border-[#E8BFC2] text-[#8B1A22]"
                    : "bg-[#E7F2E8] border-[#BBD6BF] text-[#2F5D3A]"
                }`}
              >
                {feedback.text}
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Reviews Feed */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-medium text-[#141211]">
              {starFilter
                ? `Showing ${displayedReviews.length} ${starFilter}-star ${
                    displayedReviews.length === 1 ? "review" : "reviews"
                  }`
                : `All Customer Reviews (${displayedReviews.length})`}
            </p>
            {reviews.length > 1 && (
              <select
                aria-label="Sort reviews"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="px-3 py-1.5 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-xs text-[#141211]"
              >
                <option value="recent">Most Recent</option>
                <option value="highest">Highest Rated</option>
                <option value="lowest">Lowest Rated</option>
                <option value="verified">Verified Buyers First</option>
              </select>
            )}
          </div>

          {loading ? (
            <div className="p-6 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] text-sm text-[#5C554F]">
              Loading customer reviews...
            </div>
          ) : displayedReviews.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] text-center">
              <p className="font-editorial heading-5 text-[#141211]">
                {starFilter
                  ? `No ${starFilter}-star reviews yet`
                  : "Be the first to review this silhouette"}
              </p>
              <p className="text-xs text-[#5C554F] mt-1">
                {profile
                  ? "Select your star rating on the left to share how it fits and feels."
                  : "Sign in with your Nohara account to leave the first rating."}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              {displayedReviews.map((review) => (
                <article
                  key={review.id}
                  className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1] flex flex-col gap-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#141211]">
                          {review.reviewerName}
                        </span>
                        {review.isVerifiedPurchase && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E7F2E8] border border-[#BBD6BF] text-[10px] font-medium text-[#2F5D3A]">
                            <CheckCircle size={11} weight="fill" />
                            <span>Verified Purchase</span>
                          </span>
                        )}
                        {review.isOwnReview && (
                          <span className="px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#D4C8B8] text-[10px] font-medium text-[#42050A]">
                            You
                          </span>
                        )}
                      </div>
                      <StarRatingDisplay rating={review.rating} size={14} />
                    </div>
                    <time
                      dateTime={review.createdAt}
                      className="text-[11px] font-numeric text-[#827A73]"
                    >
                      {new Date(review.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                  </div>

                  {review.title && (
                    <h4 className="text-sm font-semibold text-[#141211]">
                      {review.title}
                    </h4>
                  )}

                  {review.body ? (
                    <p className="body-6 text-[#5C554F] whitespace-pre-line">
                      {review.body}
                    </p>
                  ) : (
                    !review.title && (
                      <p className="text-xs italic text-[#827A73]">
                        Rated {review.rating} out of 5 stars.
                      </p>
                    )
                  )}

                  {review.adminReply && (
                    <div className="mt-1 p-3 rounded-xl bg-[#FAF7F2] border-l-2 border-[#42050A] text-xs">
                      <p className="font-semibold text-[#42050A]">
                        Nohara Atelier Reply
                      </p>
                      <p className="text-[#5C554F] mt-1 whitespace-pre-line">
                        {review.adminReply}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
