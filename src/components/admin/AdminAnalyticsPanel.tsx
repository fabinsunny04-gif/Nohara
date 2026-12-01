"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle, DownloadSimple, Star } from "@phosphor-icons/react";
import { formatInr, type OrderRecord, type ProductReviewRecord } from "@/lib/types";
import { StarRatingDisplay } from "@/components/StarRating";

export interface OverviewPayload {
  kpis: {
    totalRevenueInr: number;
    totalDiscountInr: number;
    paidOrdersCount: number;
    totalOrdersCount: number;
    pendingOrdersCount: number;
    aovInr: number;
    conversionRate: number;
    pageViews: number;
    productViews: number;
    addToBags: number;
    checkoutStarts: number;
    customersCount: number;
    subscribersCount: number;
  };
  dailySeries: Array<{
    date: string;
    label: string;
    revenueInr: number;
    orders: number;
    views: number;
  }>;
  topProducts: Array<{
    slug: string;
    name: string;
    unitsSold: number;
    revenueInr: number;
    views: number;
    averageRating?: number;
    reviewCount?: number;
  }>;
  sizeBreakdown: Array<{ size: string; units: number }>;
  fulfillmentCounts: Record<string, number>;
  lowStockVariants: Array<{
    id: string;
    sku: string;
    size: string;
    stockQty: number;
    productName: string;
    productSlug: string;
  }>;
  recentOrders: OrderRecord[];
  dropSubscribers: Array<{
    id: string;
    email: string;
    source: string;
    created_at: string;
  }>;
  reviewsSummary?: {
    totalReviewsCount: number;
    approvedReviewsCount: number;
    hiddenReviewsCount: number;
    verifiedReviewsCount: number;
    pendingReplyCount: number;
    averageRating: number;
    distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  };
  recentReviews?: ProductReviewRecord[];
  counts?: {
    ordersCount: number;
    productsCount: number;
    couponsCount: number;
  };
}

export function AdminAnalyticsPanel({
  data,
  onOpenOrder,
}: {
  data: OverviewPayload | null;
  onOpenOrder: (order: OrderRecord) => void;
}) {
  if (!data) {
    return (
      <div className="p-8 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] text-sm text-[#5C554F]">
        Loading storefront analytics...
      </div>
    );
  }

  const { kpis, dailySeries, topProducts, sizeBreakdown, lowStockVariants, dropSubscribers } =
    data;
  const reviewsSummary = data.reviewsSummary ?? {
    totalReviewsCount: 0,
    approvedReviewsCount: 0,
    hiddenReviewsCount: 0,
    verifiedReviewsCount: 0,
    pendingReplyCount: 0,
    averageRating: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  };
  const recentReviews = data.recentReviews ?? [];

  const maxRev = Math.max(1, ...dailySeries.map((d) => d.revenueInr));
  const funnelMax = Math.max(1, kpis.pageViews, kpis.productViews);
  const funnelSteps = [
    { label: "Page Views", value: kpis.pageViews },
    { label: "Product Views", value: kpis.productViews },
    { label: "Added to Bag", value: kpis.addToBags },
    { label: "Checkout Started", value: kpis.checkoutStarts },
    { label: "Paid Orders", value: kpis.paidOrdersCount },
  ];

  const exportSubscribersCsv = () => {
    const rows = [
      ["email", "source", "created_at"],
      ...dropSubscribers.map((s) => [s.email, s.source, s.created_at]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nohara-drop-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-[#42050A] text-[#FAF7F2] border border-[#5B0A12]">
          <p className="text-[11px] uppercase tracking-wider text-[#DFBE8E]">
            Gross Revenue (Paid)
          </p>
          <p className="font-numeric text-2xl sm:text-[26px] font-semibold tracking-tight mt-1">
            {formatInr(kpis.totalRevenueInr)}
          </p>
          <p className="text-[11px] text-[#EFE6D8]/80 mt-1">
            Coupons saved {formatInr(kpis.totalDiscountInr)}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            Paid Orders
          </p>
          <p className="font-numeric text-2xl sm:text-[26px] font-semibold tracking-tight text-[#141211] mt-1">
            {kpis.paidOrdersCount}
          </p>
          <p className="text-[11px] text-[#5C554F] mt-1">
            {kpis.totalOrdersCount} total orders
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            Pending Orders
          </p>
          <p className="font-numeric text-2xl sm:text-[26px] font-semibold tracking-tight text-[#42050A] mt-1">
            {kpis.pendingOrdersCount}
          </p>
          <p className="text-[11px] text-[#5C554F] mt-1">
            Pending or confirmed
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            Avg Order Value
          </p>
          <p className="font-numeric text-2xl sm:text-[26px] font-semibold tracking-tight text-[#141211] mt-1">
            {formatInr(kpis.aovInr)}
          </p>
          <p className="text-[11px] text-[#5C554F] mt-1">
            Conversion: {kpis.conversionRate}%
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            Customers
          </p>
          <p className="font-numeric text-2xl sm:text-[26px] font-semibold tracking-tight text-[#141211] mt-1">
            {kpis.customersCount}
          </p>
          <p className="text-[11px] text-[#5C554F] mt-1">
            Registered accounts
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            Drop Leads
          </p>
          <p className="font-numeric text-2xl sm:text-[26px] font-semibold tracking-tight text-[#141211] mt-1">
            {kpis.subscribersCount}
          </p>
          <p className="text-[11px] text-[#5C554F] mt-1">
            {kpis.pageViews} page views logged
          </p>
        </div>
      </div>

      {/* 14-day revenue chart & conversion funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-5 rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-editorial heading-5 text-[#141211]">
                14-Day Revenue Trend
              </h2>
              <p className="caption-5 text-[#5C554F]">
                Verified Cashfree paid sales by day
              </p>
            </div>
            <Link
              href="/admin/revenue"
              className="btn-secondary button-xsm !py-1.5 !px-3 shrink-0"
            >
              <span>All-Time Revenue</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          <div className="w-full overflow-x-auto">
            <div className="min-w-[440px] h-52 flex items-end gap-2 pt-6 pb-2 border-b border-[#E8E2D9]">
              {dailySeries.map((day) => {
                const pct = Math.max(4, Math.round((day.revenueInr / maxRev) * 100));
                return (
                  <div
                    key={day.date}
                    className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                    title={`${day.label}: ${formatInr(day.revenueInr)} (${day.orders} orders)`}
                  >
                    <span className="text-[10px] text-[#5C554F] opacity-0 group-hover:opacity-100 transition-opacity">
                      {day.revenueInr > 0 ? formatInr(day.revenueInr) : "₹0"}
                    </span>
                    <div
                      style={{ height: `${day.revenueInr > 0 ? pct : 3}%` }}
                      className={`w-full rounded-t transition-all ${
                        day.revenueInr > 0
                          ? "bg-[#42050A] group-hover:bg-[#6D1018]"
                          : "bg-[#EFE6D8]"
                      }`}
                    />
                  </div>
                );
              })}
            </div>
            <div className="min-w-[440px] flex gap-2 pt-1.5">
              {dailySeries.map((day, idx) => (
                <span
                  key={day.date}
                  className="flex-1 text-center text-[10px] text-[#827A73] truncate"
                >
                  {idx % 2 === 0 ? day.label : ""}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 p-5 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-editorial heading-5 text-[#141211]">
              Conversion Funnel
            </h2>
            <p className="caption-5 text-[#5C554F]">
              First-party customer journey events
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {funnelSteps.map((step) => {
              const widthPct = Math.max(
                step.value > 0 ? 6 : 2,
                Math.round((step.value / funnelMax) * 100)
              );
              return (
                <div key={step.label} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#141211] font-medium">{step.label}</span>
                    <span className="text-[#42050A] font-semibold">{step.value}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#EFE6D8] overflow-hidden">
                    <div
                      style={{ width: `${widthPct}%` }}
                      className="h-full rounded-full bg-[#42050A]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top products & size demand */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        <div className="lg:col-span-7 p-4 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-editorial heading-5 text-[#141211]">
                Top Silhouettes Performance
              </h2>
              <p className="caption-5 text-[#5C554F]">
                Leading silhouettes by revenue and views
              </p>
            </div>
            <Link
              href="/admin/products-performance"
              className="btn-secondary button-xsm !py-1.5 !px-3 shrink-0"
            >
              <span>All Products</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
          {topProducts.length === 0 ? (
            <p className="text-sm text-[#5C554F]">No view or order activity yet.</p>
          ) : (
            <div className="overflow-x-auto -mx-1 px-1">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E8E2D9] text-[#5C554F] text-[11px] uppercase">
                    <th className="py-2 pr-2">Product</th>
                    <th className="py-2 px-2 text-right">Rating</th>
                    <th className="py-2 px-2 text-right">Views</th>
                    <th className="py-2 px-2 text-right">Sold</th>
                    <th className="py-2 pl-2 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((p) => (
                    <tr key={p.slug} className="border-b border-[#F3ECE1] last:border-0">
                      <td className="py-2.5 pr-2 font-medium text-[#141211] max-w-[140px] sm:max-w-none truncate">
                        {p.name}
                      </td>
                      <td className="py-2.5 px-2 text-right font-numeric whitespace-nowrap">
                        {p.reviewCount && p.reviewCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs text-[#141211]">
                            <Star size={12} weight="fill" className="text-[#C58B2B]" />
                            <span>{(p.averageRating ?? 0).toFixed(1)}</span>
                            <span className="text-[#827A73]">({p.reviewCount})</span>
                          </span>
                        ) : (
                          <span className="text-xs text-[#827A73]">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right font-numeric text-[#5C554F]">
                        {p.views}
                      </td>
                      <td className="py-2.5 px-2 text-right font-numeric">{p.unitsSold}</td>
                      <td className="py-2.5 pl-2 text-right font-numeric font-semibold text-[#42050A]">
                        {formatInr(p.revenueInr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-4 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1] flex flex-col gap-5">
          <div>
            <h2 className="font-editorial heading-5 text-[#141211] mb-3">
              Size Demand (Units Sold)
            </h2>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {sizeBreakdown.map((s) => (
                <div
                  key={s.size}
                  className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#E6DDD1] text-center"
                >
                  <p className="text-[11px] text-[#5C554F]">{s.size}</p>
                  <p className="text-sm font-numeric font-semibold text-[#42050A] mt-0.5">
                    {s.units}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8B1A22] mb-2">
              Low Stock Alerts (≤ 5 left)
            </h3>
            {lowStockVariants.length === 0 ? (
              <p className="text-xs text-[#5C554F]">All sizes well stocked.</p>
            ) : (
              <ul className="flex flex-col gap-1.5 max-h-40 overflow-y-auto text-xs">
                {lowStockVariants.map((v) => (
                  <li
                    key={v.id}
                    className="flex justify-between p-2 rounded bg-[#FBECEC]/60 border border-[#E8BFC2]"
                  >
                    <span className="truncate">
                      {v.productName} · <strong>{v.size}</strong>
                    </span>
                    <span className="font-semibold text-[#8B1A22] shrink-0">
                      {v.stockQty} left
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders & Drop Subscribers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-5 rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1]">
          <h2 className="font-editorial heading-5 text-[#141211] mb-3">
            Latest Orders
          </h2>
          {data.recentOrders.length === 0 ? (
            <p className="text-sm text-[#5C554F]">No orders received yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {data.recentOrders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onOpenOrder(o)}
                  className="w-full text-left p-3 rounded-lg bg-[#FAF7F2] hover:bg-[#EFE6D8] border border-[#E6DDD1] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#141211]">
                      {o.orderNumber} · {o.customerName}
                    </p>
                    <p className="text-xs text-[#5C554F]">
                      {o.paymentStatus} · {o.fulfillmentStatus} ·{" "}
                      {new Date(o.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[#42050A]">
                    {formatInr(o.totalInr)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-5 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-editorial heading-5 text-[#141211]">
              Drop Subscribers ({dropSubscribers.length})
            </h2>
            {dropSubscribers.length > 0 && (
              <button
                type="button"
                onClick={exportSubscribersCsv}
                className="btn-secondary button-xsm !py-1.5 !px-3"
              >
                <DownloadSimple size={14} />
                <span>CSV</span>
              </button>
            )}
          </div>
          {dropSubscribers.length === 0 ? (
            <p className="text-xs text-[#5C554F]">No subscribers captured yet.</p>
          ) : (
            <ul className="flex flex-col gap-1.5 max-h-56 overflow-y-auto text-xs">
              {dropSubscribers.map((sub) => (
                <li
                  key={sub.id}
                  className="flex justify-between p-2 rounded bg-[#FFFFFF] border border-[#E8E2D9]"
                >
                  <span className="truncate font-medium text-[#141211]">
                    {sub.email}
                  </span>
                  <span className="text-[#827A73] shrink-0">
                    {new Date(sub.created_at).toLocaleDateString("en-IN")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Customer Ratings & Reviews Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-5 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-editorial heading-5 text-[#141211]">
                Customer Ratings Overview
              </h2>
              <p className="caption-5 text-[#5C554F]">
                Live storefront review score & verified sentiment
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#FFFFFF] border border-[#E6DDD1]">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-numeric text-3xl font-semibold text-[#141211]">
                  {reviewsSummary.approvedReviewsCount > 0
                    ? reviewsSummary.averageRating.toFixed(1)
                    : "0.0"}
                </span>
                <span className="text-xs font-numeric text-[#827A73]">/ 5</span>
              </div>
              <StarRatingDisplay
                rating={reviewsSummary.averageRating}
                size={15}
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs font-numeric text-right">
              <div>
                <span className="text-[#827A73] block text-[10px] uppercase">Total</span>
                <strong className="text-[#141211]">
                  {reviewsSummary.totalReviewsCount}
                </strong>
              </div>
              <div>
                <span className="text-[#827A73] block text-[10px] uppercase">Verified</span>
                <strong className="text-[#2F5D3A]">
                  {reviewsSummary.verifiedReviewsCount}
                </strong>
              </div>
              <div>
                <span className="text-[#827A73] block text-[10px] uppercase">Unreplied</span>
                <strong className="text-[#42050A]">
                  {reviewsSummary.pendingReplyCount}
                </strong>
              </div>
              <div>
                <span className="text-[#827A73] block text-[10px] uppercase">Hidden</span>
                <strong className="text-[#8B1A22]">
                  {reviewsSummary.hiddenReviewsCount}
                </strong>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {([5, 4, 3, 2, 1] as const).map((starLevel) => {
              const count = reviewsSummary.distribution[starLevel] ?? 0;
              const pct =
                reviewsSummary.approvedReviewsCount > 0
                  ? Math.round((count / reviewsSummary.approvedReviewsCount) * 100)
                  : 0;
              return (
                <div key={starLevel} className="flex items-center gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-0.5 w-8 shrink-0 font-numeric font-medium text-[#141211]">
                    <span>{starLevel}</span>
                    <Star size={11} weight="fill" className="text-[#C58B2B]" />
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-[#EFE6D8] overflow-hidden">
                    <div
                      style={{ width: `${count > 0 ? Math.max(4, pct) : 0}%` }}
                      className="h-full rounded-full bg-[#42050A]"
                    />
                  </div>
                  <span className="w-12 text-right font-numeric text-[11px] text-[#5C554F] shrink-0">
                    {count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 p-5 rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1] flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial heading-5 text-[#141211]">
                Recent Customer Reviews
              </h2>
              <p className="caption-5 text-[#5C554F]">
                Latest ratings, comments & moderation status
              </p>
            </div>
            <Link
              href="/admin/reviews"
              className="btn-secondary button-xsm !py-1.5 !px-3 shrink-0"
            >
              <span>Manage Reviews</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          {recentReviews.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1] text-xs text-[#5C554F]">
              No customer ratings or reviews submitted yet.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 max-h-80 overflow-y-auto pr-0.5">
              {recentReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-1.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StarRatingDisplay rating={rev.rating} size={13} />
                      <span className="font-semibold text-[#141211]">
                        {rev.productName || rev.productSlug}
                      </span>
                      <span className="text-[#5C554F]">by {rev.reviewerName}</span>
                      {rev.isVerifiedPurchase && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#E7F2E8] text-[#2F5D3A] text-[10px] font-medium">
                          <CheckCircle size={10} weight="fill" />
                          Verified
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded border ${
                          rev.isApproved
                            ? "bg-[#E7F2E8] text-[#2F5D3A] border-[#BBD6BF]"
                            : "bg-[#FBECEC] text-[#8B1A22] border-[#E8BFC2]"
                        }`}
                      >
                        {rev.isApproved ? "Published" : "Hidden"}
                      </span>
                      <span className="text-[11px] font-numeric text-[#827A73]">
                        {new Date(rev.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                  </div>
                  {(rev.title || rev.body) && (
                    <p className="text-[#5C554F] line-clamp-2">
                      {rev.title ? <strong className="text-[#141211]">{rev.title}: </strong> : null}
                      {rev.body}
                    </p>
                  )}
                  {rev.adminReply && (
                    <p className="text-[11px] text-[#42050A] italic truncate">
                      Reply: {rev.adminReply}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
