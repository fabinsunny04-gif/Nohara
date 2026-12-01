import { requireAdminPageAccess } from "@/lib/admin-page-auth";
import { mapProductReviewRow } from "@/lib/reviews";
import type { ProductReviewRecord } from "@/lib/types";
import { AdminReviewsClient } from "@/components/admin/AdminReviewsClient";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const access = await requireAdminPageAccess("/admin/reviews");
  if (!access.ok) {
    return access.fallback;
  }

  const [reviewsRes, productsRes] = await Promise.all([
    access.adminDb
      .from("product_reviews")
      .select(
        "id, product_id, product_slug, user_id, reviewer_name, rating, title, body, is_verified_purchase, is_approved, admin_reply, admin_replied_at, created_at, updated_at"
      )
      .order("created_at", { ascending: false })
      .limit(500),
    access.adminDb
      .from("products")
      .select("slug, name")
      .order("sort_order", { ascending: true }),
  ]);

  const products = (productsRes.data || []).map((p) => ({
    slug: String(p.slug),
    name: String(p.name),
  }));
  const nameBySlug = new Map(products.map((p) => [p.slug, p.name]));

  const reviews: ProductReviewRecord[] =
    !reviewsRes.error && reviewsRes.data
      ? reviewsRes.data.map((r) =>
          mapProductReviewRow(
            r as Record<string, unknown>,
            nameBySlug.get(String(r.product_slug)) || String(r.product_slug)
          )
        )
      : [];

  return (
    <AdminReviewsClient
      initialReviews={reviews}
      initialProducts={products}
      adminEmail={access.profile.email}
    />
  );
}
