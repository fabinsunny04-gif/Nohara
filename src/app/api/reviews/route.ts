import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  createAdminClient,
  createPublicSupabaseClient,
} from "@/lib/supabase/admin";
import { getAuthenticatedUserId } from "@/lib/supabase/server";
import { requireUser } from "@/lib/supabase/auth-guards";
import { computeRatingSummary } from "@/lib/reviews";

export interface PublicProductReview {
  id: string;
  productSlug: string;
  reviewerName: string;
  rating: number;
  title: string;
  body: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  adminReply: string | null;
  adminRepliedAt: string | null;
  createdAt: string;
  updatedAt: string;
  isOwnReview: boolean;
}

function toPublicReview(
  row: Record<string, unknown>,
  currentUserId: string | null
): PublicProductReview {
  return {
    id: String(row.id),
    productSlug: String(row.product_slug),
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
    isOwnReview: Boolean(currentUserId && String(row.user_id) === currentUserId),
  };
}

async function checkUserVerifiedPurchase(
  adminDb: NonNullable<ReturnType<typeof createAdminClient>>,
  userId: string,
  productSlug: string
): Promise<boolean> {
  const { data: paidOrders } = await adminDb
    .from("orders")
    .select("id")
    .eq("user_id", userId)
    .eq("payment_status", "paid")
    .limit(100);

  if (!paidOrders || paidOrders.length === 0) {
    return false;
  }

  const orderIds = paidOrders.map((o) => String(o.id));
  const { data: matchedItems } = await adminDb
    .from("order_items")
    .select("id")
    .in("order_id", orderIds)
    .eq("product_slug", productSlug)
    .limit(1);

  return Boolean(matchedItems && matchedItems.length > 0);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug")?.trim() || "";

  if (!slug) {
    return NextResponse.json(
      { error: "Product slug is required" },
      { status: 400 }
    );
  }

  const db = createAdminClient() || createPublicSupabaseClient();
  if (!db) {
    return NextResponse.json({
      reviews: [],
      summary: computeRatingSummary([]),
      hasVerifiedPurchase: false,
      reviewsEnabled: false,
    });
  }

  let currentUserId: string | null = null;
  try {
    const authRes = await getAuthenticatedUserId();
    currentUserId = authRes.userId;
  } catch {
    currentUserId = null;
  }

  const { data, error } = await db
    .from("product_reviews")
    .select(
      "id, product_slug, user_id, reviewer_name, rating, title, body, is_verified_purchase, is_approved, admin_reply, admin_replied_at, created_at, updated_at"
    )
    .eq("product_slug", slug)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    // Graceful fallback if 002_product_reviews migration has not been run yet
    return NextResponse.json({
      reviews: [],
      summary: computeRatingSummary([]),
      hasVerifiedPurchase: false,
      reviewsEnabled: false,
    });
  }

  const rawRows = (data || []) as Array<Record<string, unknown>>;
  const approvedRows = rawRows.filter((r) => Boolean(r.is_approved ?? true));
  const visibleRows = rawRows.filter(
    (r) =>
      Boolean(r.is_approved ?? true) ||
      Boolean(currentUserId && String(r.user_id) === currentUserId)
  );

  const summary = computeRatingSummary(
    approvedRows.map((r) => ({
      rating: Number(r.rating ?? 5),
      isVerifiedPurchase: Boolean(r.is_verified_purchase ?? false),
    }))
  );

  let hasVerifiedPurchase = false;
  if (currentUserId) {
    const adminDb = createAdminClient();
    if (adminDb) {
      hasVerifiedPurchase = await checkUserVerifiedPurchase(
        adminDb,
        currentUserId,
        slug
      );
    }
  }

  return NextResponse.json({
    reviews: visibleRows.map((r) => toPublicReview(r, currentUserId)),
    summary,
    hasVerifiedPurchase,
    reviewsEnabled: true,
  });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const adminDb = createAdminClient();
  if (!adminDb) {
    return NextResponse.json(
      { error: "Database service configuration is missing." },
      { status: 500 }
    );
  }

  try {
    const body = (await request.json()) as {
      productSlug?: string;
      rating?: number;
      reviewerName?: string;
      title?: string;
      body?: string;
    };

    const productSlug = String(body.productSlug || "").trim();
    const ratingNum = Number(body.rating);
    if (!productSlug) {
      return NextResponse.json(
        { error: "Product slug is required." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return NextResponse.json(
        { error: "Please select a rating between 1 and 5 stars." },
        { status: 400 }
      );
    }

    const fallbackName =
      auth.profile.fullName?.trim() ||
      auth.profile.email?.split("@")[0] ||
      "Nohara Customer";
    const reviewerName = String(body.reviewerName || fallbackName)
      .trim()
      .slice(0, 80);
    if (!reviewerName) {
      return NextResponse.json(
        { error: "Reviewer name cannot be empty." },
        { status: 400 }
      );
    }

    const title = String(body.title || "").trim().slice(0, 140);
    const reviewBody = String(body.body || "").trim().slice(0, 2000);

    const { data: product, error: prodErr } = await adminDb
      .from("products")
      .select("id, slug, name")
      .eq("slug", productSlug)
      .maybeSingle();

    if (prodErr || !product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    const isVerifiedPurchase = await checkUserVerifiedPurchase(
      adminDb,
      auth.userId,
      product.slug
    );

    const { data: savedRow, error: upsertErr } = await adminDb
      .from("product_reviews")
      .upsert(
        {
          product_id: product.id,
          product_slug: product.slug,
          user_id: auth.userId,
          reviewer_name: reviewerName,
          rating: ratingNum,
          title,
          body: reviewBody,
          is_verified_purchase: isVerifiedPurchase,
        },
        { onConflict: "product_id,user_id" }
      )
      .select(
        "id, product_slug, user_id, reviewer_name, rating, title, body, is_verified_purchase, is_approved, admin_reply, admin_replied_at, created_at, updated_at"
      )
      .single();

    if (upsertErr || !savedRow) {
      return NextResponse.json(
        { error: upsertErr?.message || "Could not save your review." },
        { status: 400 }
      );
    }

    const { data: allApproved } = await adminDb
      .from("product_reviews")
      .select("rating, is_verified_purchase")
      .eq("product_slug", product.slug)
      .eq("is_approved", true);

    const summary = computeRatingSummary(
      (allApproved || []).map((r) => ({
        rating: Number(r.rating ?? 5),
        isVerifiedPurchase: Boolean(r.is_verified_purchase ?? false),
      }))
    );

    revalidateTag("storefront", { expire: 0 });
    revalidatePath("/");
    revalidatePath("/collection");
    revalidatePath(`/products/${product.slug}`);

    return NextResponse.json({
      review: toPublicReview(savedRow as Record<string, unknown>, auth.userId),
      summary,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to post review" },
      { status: 500 }
    );
  }
}
