import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import { mapOrderRow } from "@/lib/store-data";
import { computeRatingSummary, mapProductReviewRow } from "@/lib/reviews";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { adminDb } = auth;

  const [
    ordersRes,
    analyticsRes,
    variantsRes,
    subsRes,
    profilesRes,
    productsCountRes,
    couponsCountRes,
    reviewsRes,
  ] = await Promise.all([
    adminDb
      .from("orders")
      .select("*, order_items(*), payment_transactions(*), order_events(*)")
      .order("created_at", { ascending: false })
      .limit(500),
    adminDb
      .from("analytics_events")
      .select("event_type, product_slug, path, referrer, created_at")
      .order("created_at", { ascending: false })
      .limit(5000),
    adminDb
      .from("product_variants")
      .select("id, size, sku, stock_qty, is_active, products(name, slug, primary_image)")
      .order("stock_qty", { ascending: true }),
    adminDb
      .from("drop_subscribers")
      .select("id, email, source, created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    adminDb.from("profiles").select("*", { count: "exact", head: true }),
    adminDb.from("products").select("slug, name", { count: "exact" }),
    adminDb.from("coupons").select("*", { count: "exact", head: true }),
    adminDb
      .from("product_reviews")
      .select(
        "id, product_id, product_slug, user_id, reviewer_name, rating, title, body, is_verified_purchase, is_approved, admin_reply, admin_replied_at, created_at, updated_at"
      )
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  const rawOrders = (ordersRes.data || []) as Record<string, unknown>[];
  const orders = rawOrders.map(mapOrderRow);

  const paidOrders = orders.filter((o) => o.paymentStatus === "paid");
  const totalRevenueInr = paidOrders.reduce((s, o) => s + o.totalInr, 0);
  const totalDiscountInr = paidOrders.reduce((s, o) => s + o.discountInr, 0);
  const aovInr = paidOrders.length
    ? Math.round(totalRevenueInr / paidOrders.length)
    : 0;

  // Daily series (last 14 days)
  const dayMap = new Map<
    string,
    { date: string; label: string; revenueInr: number; orders: number; views: number }
  >();
  for (let i = 13; i >= 0; i--) {
    const dt = new Date();
    dt.setDate(dt.getDate() - i);
    const iso = dt.toISOString().slice(0, 10);
    const label = dt.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
    dayMap.set(iso, { date: iso, label, revenueInr: 0, orders: 0, views: 0 });
  }

  for (const o of paidOrders) {
    const dayKey = (o.paidAt || o.createdAt).slice(0, 10);
    const entry = dayMap.get(dayKey);
    if (entry) {
      entry.revenueInr += o.totalInr;
      entry.orders += 1;
    }
  }

  const events = (analyticsRes.data || []) as Array<{
    event_type: string;
    product_slug: string | null;
    created_at: string;
  }>;

  let pageViews = 0;
  let productViews = 0;
  let addToBags = 0;
  let checkoutStarts = 0;
  const viewCountsBySlug = new Map<string, number>();

  for (const ev of events) {
    if (ev.event_type === "page_view") {
      pageViews++;
      const dayKey = ev.created_at.slice(0, 10);
      const entry = dayMap.get(dayKey);
      if (entry) entry.views++;
    } else if (ev.event_type === "product_view") {
      productViews++;
      if (ev.product_slug) {
        viewCountsBySlug.set(
          ev.product_slug,
          (viewCountsBySlug.get(ev.product_slug) || 0) + 1
        );
      }
    } else if (ev.event_type === "add_to_bag") {
      addToBags++;
    } else if (ev.event_type === "checkout_started") {
      checkoutStarts++;
    }
  }

  // Top products by units sold & revenue
  const productPerf = new Map<
    string,
    {
      slug: string;
      name: string;
      unitsSold: number;
      revenueInr: number;
      views: number;
    }
  >();
  const sizeCounts = new Map<string, number>();
  const fulfillmentCounts: Record<string, number> = {};

  for (const o of orders) {
    fulfillmentCounts[o.fulfillmentStatus] =
      (fulfillmentCounts[o.fulfillmentStatus] || 0) + 1;
  }

  for (const o of paidOrders) {
    for (const item of o.items || []) {
      const existing = productPerf.get(item.productSlug) || {
        slug: item.productSlug,
        name: item.productName,
        unitsSold: 0,
        revenueInr: 0,
        views: viewCountsBySlug.get(item.productSlug) || 0,
      };
      existing.unitsSold += item.quantity;
      existing.revenueInr += item.lineTotalInr;
      productPerf.set(item.productSlug, existing);
      sizeCounts.set(item.size, (sizeCounts.get(item.size) || 0) + item.quantity);
    }
  }

  const productNameBySlug = new Map<string, string>();
  for (const row of productsCountRes.data || []) {
    if (row.slug && row.name) {
      productNameBySlug.set(String(row.slug), String(row.name));
    }
  }

  const mappedReviews =
    !reviewsRes.error && reviewsRes.data
      ? reviewsRes.data.map((r) =>
          mapProductReviewRow(
            r as Record<string, unknown>,
            productNameBySlug.get(String(r.product_slug)) || String(r.product_slug)
          )
        )
      : [];

  const approvedReviews = mappedReviews.filter((r) => r.isApproved);
  const storeRatingStats = computeRatingSummary(approvedReviews);
  const reviewsBySlug = new Map<
    string,
    Array<{ rating: number; isVerifiedPurchase: boolean }>
  >();

  for (const rev of approvedReviews) {
    const arr = reviewsBySlug.get(rev.productSlug) || [];
    arr.push({
      rating: rev.rating,
      isVerifiedPurchase: rev.isVerifiedPurchase,
    });
    reviewsBySlug.set(rev.productSlug, arr);
  }

  for (const [slug, views] of viewCountsBySlug.entries()) {
    if (!productPerf.has(slug)) {
      productPerf.set(slug, {
        slug,
        name: productNameBySlug.get(slug) || slug,
        unitsSold: 0,
        revenueInr: 0,
        views,
      });
    }
  }

  const topProducts = Array.from(productPerf.values())
    .sort((a, b) => b.revenueInr - a.revenueInr || b.views - a.views)
    .slice(0, 8)
    .map((prod) => {
      const slugStats = computeRatingSummary(reviewsBySlug.get(prod.slug) || []);
      return {
        ...prod,
        averageRating: slugStats.averageRating,
        reviewCount: slugStats.reviewCount,
      };
    });

  const sizeBreakdown = ["XS", "S", "M", "L", "XL", "XXL"].map((size) => ({
    size,
    units: sizeCounts.get(size) || 0,
  }));

  const lowStockVariants = (variantsRes.data || [])
    .filter((v) => Number(v.stock_qty) <= 5)
    .slice(0, 20)
    .map((v) => {
      const prod = v.products as unknown as {
        name?: string;
        slug?: string;
        primary_image?: string;
      } | null;
      return {
        id: String(v.id),
        sku: String(v.sku),
        size: String(v.size),
        stockQty: Number(v.stock_qty),
        productName: prod?.name || String(v.sku),
        productSlug: prod?.slug || "",
        image: prod?.primary_image || "",
      };
    });

  const conversionRate =
    productViews > 0
      ? Number(((paidOrders.length / productViews) * 100).toFixed(2))
      : 0;

  return NextResponse.json({
    kpis: {
      totalRevenueInr,
      totalDiscountInr,
      paidOrdersCount: paidOrders.length,
      totalOrdersCount: orders.length,
      pendingOrdersCount: orders.filter(
        (o) => o.fulfillmentStatus === "pending" || o.fulfillmentStatus === "confirmed"
      ).length,
      aovInr,
      conversionRate,
      pageViews,
      productViews,
      addToBags,
      checkoutStarts,
      customersCount: profilesRes.count ?? 0,
      subscribersCount: subsRes.data?.length ?? 0,
    },
    dailySeries: Array.from(dayMap.values()),
    topProducts,
    sizeBreakdown,
    fulfillmentCounts,
    lowStockVariants,
    recentOrders: orders.slice(0, 8),
    dropSubscribers: subsRes.data || [],
    reviewsSummary: {
      totalReviewsCount: mappedReviews.length,
      approvedReviewsCount: approvedReviews.length,
      hiddenReviewsCount: mappedReviews.length - approvedReviews.length,
      verifiedReviewsCount: storeRatingStats.verifiedCount,
      pendingReplyCount: approvedReviews.filter((r) => !r.adminReply).length,
      averageRating: storeRatingStats.averageRating,
      distribution: storeRatingStats.distribution,
    },
    recentReviews: mappedReviews.slice(0, 8),
    counts: {
      ordersCount: orders.length,
      productsCount: productsCountRes.count ?? 0,
      couponsCount: couponsCountRes.count ?? 0,
    },
  });
}
