import type { ProductRatingSummary, ProductReviewRecord } from "./types";

export function emptyRatingDistribution(): Record<1 | 2 | 3 | 4 | 5, number> {
  return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
}

export function computeRatingSummary(
  rows: ReadonlyArray<{ rating: number; isVerifiedPurchase?: boolean }>
): Required<ProductRatingSummary> {
  const distribution = emptyRatingDistribution();
  if (rows.length === 0) {
    return {
      averageRating: 0,
      reviewCount: 0,
      verifiedCount: 0,
      distribution,
    };
  }

  let sum = 0;
  let verifiedCount = 0;

  for (const row of rows) {
    const clamped = Math.min(5, Math.max(1, Math.round(Number(row.rating)))) as
      | 1
      | 2
      | 3
      | 4
      | 5;
    sum += clamped;
    distribution[clamped] += 1;
    if (row.isVerifiedPurchase) {
      verifiedCount += 1;
    }
  }

  return {
    averageRating: Math.round((sum / rows.length) * 10) / 10,
    reviewCount: rows.length,
    verifiedCount,
    distribution,
  };
}

export function mapProductReviewRow(
  row: Record<string, unknown>,
  productName?: string
): ProductReviewRecord {
  return {
    id: String(row.id),
    productId: String(row.product_id),
    productSlug: String(row.product_slug),
    productName,
    userId: String(row.user_id),
    reviewerName: String(row.reviewer_name ?? "Nohara Customer"),
    rating: Math.min(5, Math.max(1, Math.round(Number(row.rating ?? 5)))),
    title: String(row.title ?? ""),
    body: String(row.body ?? ""),
    isVerifiedPurchase: Boolean(row.is_verified_purchase ?? false),
    isApproved: Boolean(row.is_approved ?? true),
    adminReply: row.admin_reply ? String(row.admin_reply) : null,
    adminRepliedAt: row.admin_replied_at ? String(row.admin_replied_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at || row.created_at),
  };
}
