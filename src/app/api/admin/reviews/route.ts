import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import { computeRatingSummary, mapProductReviewRow } from "@/lib/reviews";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const [reviewsRes, productsRes] = await Promise.all([
    auth.adminDb
      .from("product_reviews")
      .select(
        "id, product_id, product_slug, user_id, reviewer_name, rating, title, body, is_verified_purchase, is_approved, admin_reply, admin_replied_at, created_at, updated_at"
      )
      .order("created_at", { ascending: false })
      .limit(500),
    auth.adminDb.from("products").select("slug, name"),
  ]);

  if (reviewsRes.error) {
    return NextResponse.json({
      reviews: [],
      summary: computeRatingSummary([]),
      products: (productsRes.data || []).map((p) => ({
        slug: String(p.slug),
        name: String(p.name),
      })),
    });
  }

  const nameBySlug = new Map<string, string>();
  for (const p of productsRes.data || []) {
    nameBySlug.set(String(p.slug), String(p.name));
  }

  const reviews = (reviewsRes.data || []).map((r) =>
    mapProductReviewRow(
      r as Record<string, unknown>,
      nameBySlug.get(String(r.product_slug)) || String(r.product_slug)
    )
  );

  const summary = computeRatingSummary(reviews);

  return NextResponse.json({
    reviews,
    summary,
    products: Array.from(nameBySlug.entries()).map(([slug, name]) => ({
      slug,
      name,
    })),
  });
}
