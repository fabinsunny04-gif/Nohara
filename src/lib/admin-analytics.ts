import { createAdminClient } from "@/lib/supabase/admin";
import { mapOrderRow } from "@/lib/store-data";
import { ALL_SIZES, type PaymentStatus, type ProductSize } from "@/lib/types";
import {
  toIstDateIso,
  type AdminProductsPerformancePayload,
  type AdminRevenuePayload,
  type AnalyticsRangeKey,
  type ProductPerformanceRow,
  type RevenueOrderRow,
  type RevenueSummaryStats,
} from "./admin-analytics-shared";

type AdminDbClient = NonNullable<ReturnType<typeof createAdminClient>>;

function getRangeCutoffDateIso(range: AnalyticsRangeKey): string | null {
  if (range === "all") return null;
  const todayIst = toIstDateIso(new Date().toISOString());
  const [yStr, mStr, dStr] = todayIst.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);

  if (range === "month") {
    return `${yStr}-${mStr}-01`;
  }
  if (range === "year") {
    return `${yStr}-01-01`;
  }

  const baseUtc = new Date(Date.UTC(y, m - 1, d));
  const offsetDays = range === "30d" ? 29 : 89;
  baseUtc.setUTCDate(baseUtc.getUTCDate() - offsetDays);
  const ry = baseUtc.getUTCFullYear();
  const rm = String(baseUtc.getUTCMonth() + 1).padStart(2, "0");
  const rd = String(baseUtc.getUTCDate()).padStart(2, "0");
  return `${ry}-${rm}-${rd}`;
}

function getRangeStartTimestampIso(range: AnalyticsRangeKey): string | null {
  const istDate = getRangeCutoffDateIso(range);
  if (!istDate) return null;
  return new Date(`${istDate}T00:00:00+05:30`).toISOString();
}

function formatPaymentMethodLabel(raw: string | null | undefined): string {
  if (!raw) return "Cashfree Checkout";
  const clean = raw.trim().toLowerCase();
  if (!clean) return "Cashfree Checkout";
  if (clean.includes("upi")) return "UPI";
  if (clean.includes("credit") || clean.includes("debit") || clean.includes("card")) {
    return "Card";
  }
  if (clean.includes("net_banking") || clean.includes("netbanking")) {
    return "NetBanking";
  }
  if (clean.includes("wallet") || clean.includes("app")) return "Wallet";
  return raw
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function fetchAllPaginated<T>(
  fetchBatch: (
    from: number,
    to: number
  ) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const batchSize = 1000;
  const results: T[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await fetchBatch(from, from + batchSize - 1);
    if (error) {
      throw new Error(error.message);
    }
    const rows = data ?? [];
    results.push(...rows);
    if (rows.length < batchSize) break;
    from += batchSize;
  }

  return results;
}

export async function getAdminRevenueDetails(
  adminDb: AdminDbClient
): Promise<AdminRevenuePayload> {
  const rawOrders = await fetchAllPaginated<Record<string, unknown>>((from, to) =>
    adminDb
      .from("orders")
      .select(
        "id, order_number, user_id, customer_name, customer_email, customer_phone, shipping_address, subtotal_inr, discount_inr, shipping_inr, total_inr, coupon_code, payment_status, fulfillment_status, cashfree_order_id, cashfree_payment_id, paid_at, created_at, updated_at, order_items(id, order_id, product_id, product_slug, product_name, size, quantity, unit_price_inr, line_total_inr), payment_transactions(id, order_id, gateway, status, payment_method, amount_inr, currency, created_at)"
      )
      .order("created_at", { ascending: false })
      .range(from, to)
  );

  const mapped = rawOrders.map(mapOrderRow);

  const rows: RevenueOrderRow[] = mapped.map((o) => {
    const txList = o.transactions ?? [];
    const successTx = txList.find(
      (t) =>
        t.status.toUpperCase() === "SUCCESS" &&
        Boolean(t.paymentMethod)
    );
    const anyTxWithMethod = txList.find((t) => Boolean(t.paymentMethod));
    const paymentMethod = formatPaymentMethodLabel(
      successTx?.paymentMethod ?? anyTxWithMethod?.paymentMethod
    );

    const items = o.items ?? [];
    const itemsCount = items.reduce((s, it) => s + it.quantity, 0);
    const itemsSummary =
      items.length > 0
        ? items.map((it) => `${it.productName} (${it.size}×${it.quantity})`).join(", ")
        : "No line items";

    const effectiveTimestamp = o.paidAt || o.createdAt;
    return {
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      customerEmail: o.customerEmail,
      subtotalInr: o.subtotalInr,
      discountInr: o.discountInr,
      shippingInr: o.shippingInr,
      totalInr: o.totalInr,
      couponCode: o.couponCode,
      paymentStatus: o.paymentStatus,
      fulfillmentStatus: o.fulfillmentStatus,
      paymentMethod,
      paidAt: o.paidAt,
      createdAt: o.createdAt,
      effectiveIstDate: toIstDateIso(effectiveTimestamp),
      itemsCount,
      itemsSummary,
    };
  });

  const paid = rows.filter((r) => r.paymentStatus === "paid");
  const refunded = rows.filter(
    (r) => r.paymentStatus === "refunded" || r.paymentStatus === "partially_refunded"
  );
  const pending = rows.filter((r) => r.paymentStatus === "pending");
  const failed = rows.filter((r) => r.paymentStatus === "failed");

  const paidRevenueInr = paid.reduce((s, r) => s + r.totalInr, 0);
  const paidSubtotalInr = paid.reduce((s, r) => s + r.subtotalInr, 0);
  const paidDiscountInr = paid.reduce((s, r) => s + r.discountInr, 0);
  const paidShippingInr = paid.reduce((s, r) => s + r.shippingInr, 0);

  const summary: RevenueSummaryStats = {
    paidRevenueInr,
    paidSubtotalInr,
    paidDiscountInr,
    paidShippingInr,
    paidOrdersCount: paid.length,
    aovInr: paid.length ? Math.round(paidRevenueInr / paid.length) : 0,
    refundedRevenueInr: refunded.reduce((s, r) => s + r.totalInr, 0),
    refundedOrdersCount: refunded.length,
    pendingRevenueInr: pending.reduce((s, r) => s + r.totalInr, 0),
    pendingOrdersCount: pending.length,
    failedOrdersCount: failed.length,
    totalOrdersCount: rows.length,
    couponOrdersCount: paid.filter((r) => Boolean(r.couponCode)).length,
    firstOrderDate: rows.length ? rows[rows.length - 1].effectiveIstDate : null,
    latestOrderDate: rows.length ? rows[0].effectiveIstDate : null,
  };

  return {
    orders: rows,
    summary,
    fetchedAt: new Date().toISOString(),
  };
}

function emptySizeCounts(): Record<ProductSize, number> {
  return {
    XS: 0,
    S: 0,
    M: 0,
    L: 0,
    XL: 0,
    XXL: 0,
  };
}

export async function getAdminProductsPerformance(
  adminDb: AdminDbClient,
  range: AnalyticsRangeKey = "all"
): Promise<AdminProductsPerformancePayload> {
  const startIso = getRangeStartTimestampIso(range);
  const sizeIndex = new Map(ALL_SIZES.map((s, idx) => [s, idx]));

  const [productsRes, rawOrders, rawEvents, reviewsRes] = await Promise.all([
    adminDb
      .from("products")
      .select(
        "id, slug, name, category, price_inr, compare_at_price_inr, primary_image, is_active, sort_order, product_variants(size, sku, stock_qty, is_active)"
      )
      .order("sort_order", { ascending: true }),
    fetchAllPaginated<Record<string, unknown>>((from, to) => {
      let query = adminDb
        .from("orders")
        .select(
          "id, payment_status, paid_at, created_at, order_items(product_slug, product_name, size, quantity, line_total_inr)"
        )
        .order("created_at", { ascending: false })
        .range(from, to);
      if (startIso) {
        query = query.gte("created_at", startIso);
      }
      return query;
    }),
    fetchAllPaginated<{
      event_type: string;
      product_slug: string | null;
      metadata: Record<string, unknown> | null;
      created_at: string;
    }>((from, to) => {
      let query = adminDb
        .from("analytics_events")
        .select("event_type, product_slug, metadata, created_at")
        .in("event_type", [
          "product_view",
          "add_to_bag",
          "wishlist_toggle",
          "checkout_started",
        ])
        .order("created_at", { ascending: false })
        .range(from, to);
      if (startIso) {
        query = query.gte("created_at", startIso);
      }
      return query;
    }),
    (() => {
      let query = adminDb
        .from("product_reviews")
        .select("product_slug, rating")
        .eq("is_approved", true);
      if (startIso) {
        query = query.gte("created_at", startIso);
      }
      return query;
    })(),
  ]);

  if (productsRes.error) {
    throw new Error(productsRes.error.message);
  }

  const productMap = new Map<string, ProductPerformanceRow>();

  for (const row of productsRes.data ?? []) {
    const rawVars = Array.isArray(row.product_variants)
      ? (row.product_variants as Array<Record<string, unknown>>)
      : [];

    const variantStock = rawVars
      .map((v) => ({
        size: String(v.size) as ProductSize,
        sku: String(v.sku ?? ""),
        stockQty: Number(v.stock_qty ?? 0),
        isActive: Boolean(v.is_active ?? true),
      }))
      .sort((a, b) => (sizeIndex.get(a.size) ?? 9) - (sizeIndex.get(b.size) ?? 9));

    const activeVariants = variantStock.filter((v) => v.isActive);
    const totalStock = activeVariants.reduce((s, v) => s + v.stockQty, 0);
    const lowStockSizes = activeVariants
      .filter((v) => v.stockQty <= 5)
      .map((v) => ({ size: v.size, stockQty: v.stockQty }));

    const slug = String(row.slug);
    productMap.set(slug, {
      slug,
      name: String(row.name),
      category: String(row.category ?? "Signature Drop"),
      primaryImage: String(row.primary_image ?? ""),
      priceInr: Number(row.price_inr ?? 0),
      compareAtPriceInr:
        row.compare_at_price_inr !== null && row.compare_at_price_inr !== undefined
          ? Number(row.compare_at_price_inr)
          : null,
      isActive: Boolean(row.is_active ?? true),
      isCatalogProduct: true,
      views: 0,
      addToBagCount: 0,
      wishlistAdds: 0,
      buyNowClicks: 0,
      unitsSold: 0,
      pendingUnits: 0,
      refundedUnits: 0,
      revenueInr: 0,
      ordersCount: 0,
      avgSellingPriceInr: 0,
      viewToBagRate: 0,
      conversionRate: 0,
      averageRating: 0,
      reviewCount: 0,
      sizeUnitsSold: emptySizeCounts(),
      totalStock,
      lowStockSizes,
      variantStock,
      lastSoldAt: null,
    });
  }

  const ensureProductRow = (slug: string, fallbackName?: string): ProductPerformanceRow => {
    const existing = productMap.get(slug);
    if (existing) return existing;
    const created: ProductPerformanceRow = {
      slug,
      name: fallbackName || slug,
      category: "Archived / Legacy",
      primaryImage: "",
      priceInr: 0,
      compareAtPriceInr: null,
      isActive: false,
      isCatalogProduct: false,
      views: 0,
      addToBagCount: 0,
      wishlistAdds: 0,
      buyNowClicks: 0,
      unitsSold: 0,
      pendingUnits: 0,
      refundedUnits: 0,
      revenueInr: 0,
      ordersCount: 0,
      avgSellingPriceInr: 0,
      viewToBagRate: 0,
      conversionRate: 0,
      averageRating: 0,
      reviewCount: 0,
      sizeUnitsSold: emptySizeCounts(),
      totalStock: 0,
      lowStockSizes: [],
      variantStock: [],
      lastSoldAt: null,
    };
    productMap.set(slug, created);
    return created;
  };

  for (const ev of rawEvents) {
    if (!ev.product_slug) continue;
    const entry = ensureProductRow(ev.product_slug);
    if (ev.event_type === "product_view") {
      entry.views += 1;
    } else if (ev.event_type === "add_to_bag") {
      entry.addToBagCount += 1;
    } else if (ev.event_type === "wishlist_toggle") {
      if (ev.metadata?.action !== "remove") {
        entry.wishlistAdds += 1;
      }
    } else if (ev.event_type === "checkout_started") {
      entry.buyNowClicks += 1;
    }
  }

  const paidOrderIdsBySlug = new Map<string, Set<string>>();

  for (const o of rawOrders) {
    const orderId = String(o.id);
    const paymentStatus = String(o.payment_status ?? "pending") as PaymentStatus;
    const paidAtOrCreated = String(o.paid_at || o.created_at);
    const items = Array.isArray(o.order_items)
      ? (o.order_items as Array<Record<string, unknown>>)
      : [];

    for (const item of items) {
      const slug = String(item.product_slug ?? "");
      if (!slug) continue;
      const entry = ensureProductRow(slug, String(item.product_name ?? slug));
      const qty = Number(item.quantity ?? 1);
      const lineTotal = Number(item.line_total_inr ?? 0);
      const size = String(item.size ?? "M") as ProductSize;

      if (paymentStatus === "paid") {
        entry.unitsSold += qty;
        entry.revenueInr += lineTotal;
        if (ALL_SIZES.includes(size)) {
          entry.sizeUnitsSold[size] += qty;
        }
        if (!entry.lastSoldAt || paidAtOrCreated > entry.lastSoldAt) {
          entry.lastSoldAt = paidAtOrCreated;
        }
        const set = paidOrderIdsBySlug.get(slug) ?? new Set<string>();
        set.add(orderId);
        paidOrderIdsBySlug.set(slug, set);
      } else if (paymentStatus === "pending") {
        entry.pendingUnits += qty;
      } else if (
        paymentStatus === "refunded" ||
        paymentStatus === "partially_refunded"
      ) {
        entry.refundedUnits += qty;
      }
    }
  }

  const ratingAccBySlug = new Map<string, { sum: number; count: number }>();
  let storeRatingSum = 0;
  let storeRatingCount = 0;

  if (!reviewsRes.error && reviewsRes.data) {
    for (const r of reviewsRes.data) {
      const slug = String(r.product_slug || "");
      const val = Math.min(5, Math.max(1, Number(r.rating ?? 5)));
      if (!slug) continue;
      const cur = ratingAccBySlug.get(slug) || { sum: 0, count: 0 };
      cur.sum += val;
      cur.count += 1;
      ratingAccBySlug.set(slug, cur);
      storeRatingSum += val;
      storeRatingCount += 1;
    }
  }

  const products: ProductPerformanceRow[] = Array.from(productMap.values()).map(
    (p) => {
      const ordersCount = paidOrderIdsBySlug.get(p.slug)?.size ?? 0;
      const avgSellingPriceInr =
        p.unitsSold > 0 ? Math.round(p.revenueInr / p.unitsSold) : p.priceInr;
      const viewToBagRate =
        p.views > 0 ? Number(((p.addToBagCount / p.views) * 100).toFixed(1)) : 0;
      const conversionRate =
        p.views > 0 ? Number(((ordersCount / p.views) * 100).toFixed(2)) : 0;
      const rAcc = ratingAccBySlug.get(p.slug);
      const reviewCount = rAcc?.count ?? 0;
      const averageRating =
        reviewCount > 0 ? Math.round((rAcc!.sum / reviewCount) * 10) / 10 : 0;

      return {
        ...p,
        ordersCount,
        avgSellingPriceInr,
        viewToBagRate,
        conversionRate,
        averageRating,
        reviewCount,
      };
    }
  );

  products.sort(
    (a, b) =>
      b.revenueInr - a.revenueInr ||
      b.unitsSold - a.unitsSold ||
      b.views - a.views ||
      a.name.localeCompare(b.name)
  );

  const totalRevenueInr = products.reduce((s, p) => s + p.revenueInr, 0);
  const totalUnitsSold = products.reduce((s, p) => s + p.unitsSold, 0);
  const totalViews = products.reduce((s, p) => s + p.views, 0);
  const totalAddToBags = products.reduce((s, p) => s + p.addToBagCount, 0);
  const totalWishlistAdds = products.reduce((s, p) => s + p.wishlistAdds, 0);
  const totalPaidOrderRefs = products.reduce((s, p) => s + p.ordersCount, 0);

  return {
    range,
    products,
    summary: {
      totalProductsCount: products.length,
      activeProductsCount: products.filter((p) => p.isActive).length,
      totalRevenueInr,
      totalUnitsSold,
      totalViews,
      totalAddToBags,
      totalWishlistAdds,
      avgConversionRate:
        totalViews > 0
          ? Number(((totalPaidOrderRefs / totalViews) * 100).toFixed(2))
          : 0,
      lowStockProductsCount: products.filter(
        (p) => p.isCatalogProduct && p.isActive && p.lowStockSizes.length > 0
      ).length,
      zeroSalesProductsCount: products.filter(
        (p) => p.isCatalogProduct && p.unitsSold === 0
      ).length,
      totalReviewsCount: storeRatingCount,
      avgStoreRating:
        storeRatingCount > 0
          ? Math.round((storeRatingSum / storeRatingCount) * 10) / 10
          : 0,
    },
    fetchedAt: new Date().toISOString(),
  };
}
