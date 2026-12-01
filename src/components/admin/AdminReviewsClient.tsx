"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowsClockwise,
  CheckCircle,
  DownloadSimple,
  Eye,
  EyeSlash,
  MagnifyingGlass,
  Star,
  Trash,
} from "@phosphor-icons/react";
import { escapeCsvCell, toIstDateIso } from "@/lib/admin-analytics-shared";
import { computeRatingSummary } from "@/lib/reviews";
import type { ProductRatingSummary, ProductReviewRecord } from "@/lib/types";
import { StarRatingDisplay } from "@/components/StarRating";

type VisibilityFilter = "all" | "approved" | "hidden" | "unreplied";

export function AdminReviewsClient({
  initialReviews,
  initialProducts,
  adminEmail,
}: {
  initialReviews: ProductReviewRecord[];
  initialProducts: Array<{ slug: string; name: string }>;
  adminEmail: string | null;
}) {
  const [reviews, setReviews] = useState<ProductReviewRecord[]>(initialReviews);
  const [products, setProducts] = useState(initialProducts);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<VisibilityFilter>("all");
  const [productFilter, setProductFilter] = useState<string>("all");

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");

  const handleRefresh = async () => {
    setRefreshing(true);
    setFeedback("");
    try {
      const res = await fetch("/api/admin/reviews", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as {
          reviews?: ProductReviewRecord[];
          products?: Array<{ slug: string; name: string }>;
        };
        setReviews(json.reviews || []);
        if (json.products) setProducts(json.products);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const approvedSummary: Required<ProductRatingSummary> = useMemo(
    () => computeRatingSummary(reviews.filter((r) => r.isApproved)),
    [reviews]
  );

  const unrepliedCount = useMemo(
    () => reviews.filter((r) => r.isApproved && !r.adminReply).length,
    [reviews]
  );

  const filteredReviews = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (ratingFilter !== null && r.rating !== ratingFilter) return false;
      if (statusFilter === "approved" && !r.isApproved) return false;
      if (statusFilter === "hidden" && r.isApproved) return false;
      if (statusFilter === "unreplied" && Boolean(r.adminReply)) return false;
      if (productFilter !== "all" && r.productSlug !== productFilter) return false;

      if (!q) return true;
      return (
        r.reviewerName.toLowerCase().includes(q) ||
        (r.productName || r.productSlug).toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.body.toLowerCase().includes(q) ||
        (r.adminReply || "").toLowerCase().includes(q)
      );
    });
  }, [reviews, ratingFilter, statusFilter, productFilter, search]);

  const toggleApproval = async (rev: ProductReviewRecord) => {
    setBusyId(rev.id);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(rev.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isApproved: !rev.isApproved }),
      });
      const json = (await res.json()) as {
        error?: string;
        review?: ProductReviewRecord;
      };
      if (!res.ok || !json.review) {
        setFeedback(json.error || "Could not update review status.");
        return;
      }
      setReviews((prev) =>
        prev.map((item) =>
          item.id === rev.id
            ? { ...json.review!, productName: item.productName }
            : item
        )
      );
    } finally {
      setBusyId(null);
    }
  };

  const saveReply = async (rev: ProductReviewRecord) => {
    const text = (replyDrafts[rev.id] ?? rev.adminReply ?? "").trim();
    setBusyId(rev.id);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(rev.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminReply: text || null }),
      });
      const json = (await res.json()) as {
        error?: string;
        review?: ProductReviewRecord;
      };
      if (!res.ok || !json.review) {
        setFeedback(json.error || "Could not save reply.");
        return;
      }
      setReviews((prev) =>
        prev.map((item) =>
          item.id === rev.id
            ? { ...json.review!, productName: item.productName }
            : item
        )
      );
      setReplyingId(null);
    } finally {
      setBusyId(null);
    }
  };

  const deleteReview = async (rev: ProductReviewRecord) => {
    if (!window.confirm(`Delete review by ${rev.reviewerName}?`)) return;
    setBusyId(rev.id);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(rev.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setReviews((prev) => prev.filter((item) => item.id !== rev.id));
      } else {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setFeedback(j.error || "Could not delete review.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const exportCsv = () => {
    const headers = [
      "Product",
      "Product Slug",
      "Reviewer",
      "Rating",
      "Verified Purchase",
      "Published",
      "Title",
      "Review Body",
      "Admin Reply",
      "Date (IST)",
    ];
    const rows = filteredReviews.map((r) => [
      r.productName || r.productSlug,
      r.productSlug,
      r.reviewerName,
      r.rating,
      r.isVerifiedPurchase ? "Yes" : "No",
      r.isApproved ? "Published" : "Hidden",
      r.title,
      r.body,
      r.adminReply || "",
      toIstDateIso(r.createdAt),
    ]);
    const csv = [headers, ...rows]
      .map((line) => line.map(escapeCsvCell).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nohara-customer-reviews-${toIstDateIso(
      new Date().toISOString()
    )}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="py-6 sm:py-12 px-3.5 sm:px-8 max-w-[1440px] mx-auto flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E6DDD1]">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#42050A] hover:underline mb-2"
          >
            <ArrowLeft size={14} />
            <span>Back to Analytics</span>
          </Link>
          <p className="caption-5 tracking-[0.2em] uppercase text-[#42050A]">
            CUSTOMER VOICE & MODERATION
          </p>
          <h1 className="font-editorial heading-3 sm:heading-2 text-[#141211] mt-1">
            Customer Ratings &amp; Reviews
          </h1>
          <p className="caption-5 sm:caption-2 text-[#5C554F] mt-1">
            {adminEmail ? `${adminEmail} · ` : ""}
            Monitor customer ratings, reply to shoppers, and moderate reviews
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-secondary button-sm justify-center"
          >
            <ArrowsClockwise
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredReviews.length === 0}
            className="btn-main button-sm justify-center disabled:opacity-45"
          >
            <DownloadSimple size={15} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-[#FBECEC] border border-[#E8BFC2] text-xs text-[#8B1A22]">
          {feedback}
        </div>
      )}

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-[#42050A] text-[#FAF7F2] border border-[#5B0A12]">
          <p className="text-[11px] uppercase tracking-wider text-[#DFBE8E]">
            Store Average Rating
          </p>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="font-numeric text-2xl sm:text-3xl font-semibold tracking-tight">
              {approvedSummary.reviewCount > 0
                ? approvedSummary.averageRating.toFixed(1)
                : "0.0"}
            </span>
            <span className="text-xs text-[#EFE6D8]/80 font-numeric">/ 5</span>
          </div>
          <p className="text-[11px] text-[#EFE6D8]/80 mt-1">
            Across {approvedSummary.reviewCount} published reviews
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            Total Submitted
          </p>
          <p className="font-numeric text-2xl sm:text-3xl font-semibold tracking-tight text-[#141211] mt-1">
            {reviews.length}
          </p>
          <p className="text-[11px] text-[#5C554F] mt-1">
            {reviews.length - approvedSummary.reviewCount} hidden by admin
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            Verified Buyer Reviews
          </p>
          <p className="font-numeric text-2xl sm:text-3xl font-semibold tracking-tight text-[#2F5D3A] mt-1">
            {approvedSummary.verifiedCount}
          </p>
          <p className="text-[11px] text-[#5C554F] mt-1">
            Matched to paid Cashfree orders
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            Awaiting Reply
          </p>
          <p className="font-numeric text-2xl sm:text-3xl font-semibold tracking-tight text-[#42050A] mt-1">
            {unrepliedCount}
          </p>
          <p className="text-[11px] text-[#5C554F] mt-1">
            Published reviews without reply
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setRatingFilter(null)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                ratingFilter === null
                  ? "bg-[#42050A] border-[#42050A] text-[#FAF7F2]"
                  : "bg-[#FFFFFF] border-[#E6DDD1] text-[#141211]"
              }`}
            >
              All Stars
            </button>
            {[5, 4, 3, 2, 1].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setRatingFilter(ratingFilter === s ? null : s)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  ratingFilter === s
                    ? "bg-[#42050A] border-[#42050A] text-[#FAF7F2]"
                    : "bg-[#FFFFFF] border-[#E6DDD1] text-[#141211]"
                }`}
              >
                <span>{s}</span>
                <Star size={11} weight="fill" className="text-[#C58B2B]" />
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <div className="relative">
              <MagnifyingGlass
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#827A73]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, kurti, text..."
                className="w-full sm:w-56 pl-8 pr-3 py-1.5 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-xs focus-ring"
              />
            </div>

            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-xs text-[#141211]"
            >
              <option value="all">All Silhouettes</option>
              {products.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as VisibilityFilter)}
              className="px-3 py-1.5 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-xs text-[#141211]"
            >
              <option value="all">All Statuses</option>
              <option value="approved">Published Only</option>
              <option value="hidden">Hidden Only</option>
              <option value="unreplied">Awaiting Reply</option>
            </select>
          </div>
        </div>
      </div>

      {/* Reviews List */}
      {filteredReviews.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] text-center text-sm text-[#5C554F]">
          No customer reviews match your filters.
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          {filteredReviews.map((rev) => {
            const isReplying = replyingId === rev.id;
            const draftVal = replyDrafts[rev.id] ?? rev.adminReply ?? "";
            const isBusy = busyId === rev.id;

            return (
              <article
                key={rev.id}
                className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1] flex flex-col gap-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StarRatingDisplay rating={rev.rating} size={15} />
                      <Link
                        href={`/products/${rev.productSlug}`}
                        className="font-semibold text-sm text-[#42050A] hover:underline"
                      >
                        {rev.productName || rev.productSlug}
                      </Link>
                      <span className="text-xs text-[#5C554F]">
                        · {rev.reviewerName}
                      </span>
                      {rev.isVerifiedPurchase && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E7F2E8] border border-[#BBD6BF] text-[10px] font-medium text-[#2F5D3A]">
                          <CheckCircle size={10} weight="fill" />
                          Verified Buyer
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-numeric text-[#827A73]">
                      Posted {toIstDateIso(rev.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => toggleApproval(rev)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer disabled:opacity-50 ${
                        rev.isApproved
                          ? "bg-[#E7F2E8] text-[#2F5D3A] border-[#BBD6BF]"
                          : "bg-[#FBECEC] text-[#8B1A22] border-[#E8BFC2]"
                      }`}
                    >
                      {rev.isApproved ? <Eye size={13} /> : <EyeSlash size={13} />}
                      <span>{rev.isApproved ? "Published" : "Hidden"}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setReplyingId(isReplying ? null : rev.id);
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [rev.id]: prev[rev.id] ?? rev.adminReply ?? "",
                        }));
                      }}
                      className="btn-secondary button-xsm !py-1 !px-2.5"
                    >
                      {rev.adminReply ? "Edit Reply" : "Reply"}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => deleteReview(rev)}
                      aria-label="Delete review"
                      className="p-1.5 rounded-lg border border-[#E8BFC2] bg-[#FBECEC] text-[#8B1A22] hover:bg-[#8B1A22] hover:text-[#FFFFFF] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                </div>

                {rev.title && (
                  <h3 className="text-sm font-semibold text-[#141211]">
                    {rev.title}
                  </h3>
                )}

                {rev.body ? (
                  <p className="body-6 text-[#5C554F] whitespace-pre-line">
                    {rev.body}
                  </p>
                ) : (
                  !rev.title && (
                    <p className="text-xs italic text-[#827A73]">
                      Star-only rating ({rev.rating}/5)
                    </p>
                  )
                )}

                {rev.adminReply && !isReplying && (
                  <div className="p-3 rounded-xl bg-[#FAF7F2] border-l-2 border-[#42050A] text-xs">
                    <p className="font-semibold text-[#42050A]">
                      Nohara Atelier Reply
                    </p>
                    <p className="text-[#5C554F] mt-1 whitespace-pre-line">
                      {rev.adminReply}
                    </p>
                  </div>
                )}

                {isReplying && (
                  <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-2">
                    <label className="text-xs font-medium text-[#141211]">
                      Official Nohara Reply
                    </label>
                    <textarea
                      rows={2}
                      value={draftVal}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [rev.id]: e.target.value,
                        }))
                      }
                      placeholder="Thank the customer or address sizing/care feedback..."
                      className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-xs focus-ring"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setReplyingId(null)}
                        className="btn-secondary button-xsm !py-1 !px-3"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => saveReply(rev)}
                        className="btn-main button-xsm !py-1 !px-3 disabled:opacity-50"
                      >
                        {isBusy ? "Saving..." : "Save Reply"}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
