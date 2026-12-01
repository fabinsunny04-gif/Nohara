"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowsClockwise,
  DownloadSimple,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import {
  escapeCsvCell,
  toIstDateIso,
  type AdminRevenuePayload,
  type RevenueOrderRow,
} from "@/lib/admin-analytics-shared";
import { formatInr, type PaymentStatus } from "@/lib/types";

type PeriodFilter = "all" | "month" | "30d" | "90d" | "year" | "custom";
type Granularity = "daily" | "monthly" | "yearly";
type LedgerStatusFilter = "all" | "paid" | "refunded" | "pending" | "failed";

interface RevenueBucket {
  key: string;
  label: string;
  shortLabel: string;
  paidOrders: number;
  subtotalInr: number;
  discountInr: number;
  shippingInr: number;
  revenueInr: number;
  aovInr: number;
}

const PERIOD_OPTIONS: Array<{ id: PeriodFilter; label: string }> = [
  { id: "all", label: "All Time" },
  { id: "month", label: "This Month" },
  { id: "30d", label: "Last 30 Days" },
  { id: "90d", label: "Last 90 Days" },
  { id: "year", label: "This Year" },
  { id: "custom", label: "Custom Dates" },
];

function paymentBadgeClass(status: PaymentStatus): string {
  if (status === "paid") return "bg-[#E7F2E8] text-[#2F5D3A] border-[#BBD6BF]";
  if (status === "refunded" || status === "partially_refunded") {
    return "bg-[#FAF2E3] text-[#7A5413] border-[#E4CFA3]";
  }
  if (status === "failed") return "bg-[#FBECEC] text-[#8B1A22] border-[#E8BFC2]";
  return "bg-[#F4EFE6] text-[#5C554F] border-[#D9CEBE]";
}

function addDaysToIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function formatDayLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatMonthShort(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

function enumerateMonths(startMonth: string, endMonth: string): string[] {
  const [sy, sm] = startMonth.split("-").map(Number);
  const [ey, em] = endMonth.split("-").map(Number);
  const out: string[] = [];
  let y = sy;
  let m = sm;
  let guard = 0;
  while ((y < ey || (y === ey && m <= em)) && guard < 120) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    guard += 1;
  }
  return out;
}

export function AdminRevenueDetailClient({
  initialData,
  adminEmail,
}: {
  initialData: AdminRevenuePayload;
  adminEmail: string | null;
}) {
  const [data, setData] = useState<AdminRevenuePayload>(initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState("");

  const todayIst = useMemo(() => toIstDateIso(new Date().toISOString()), []);
  const [period, setPeriod] = useState<PeriodFilter>("all");
  const [customFrom, setCustomFrom] = useState(() => addDaysToIso(toIstDateIso(new Date().toISOString()), -29));
  const [customTo, setCustomTo] = useState(() => toIstDateIso(new Date().toISOString()));
  const [granularity, setGranularity] = useState<Granularity>("monthly");
  const [selectedBucketKey, setSelectedBucketKey] = useState<string | null>(null);

  const [ledgerStatus, setLedgerStatus] = useState<LedgerStatusFilter>("all");
  const [search, setSearch] = useState("");

  const handleRefresh = async () => {
    setRefreshing(true);
    setRefreshError("");
    try {
      const res = await fetch("/api/admin/revenue", { cache: "no-store" });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setRefreshError(j.error || "Could not refresh revenue ledger.");
      } else {
        setData((await res.json()) as AdminRevenuePayload);
      }
    } catch {
      setRefreshError("Network error while refreshing revenue data.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleSelectPeriod = (nextPeriod: PeriodFilter) => {
    setPeriod(nextPeriod);
    setSelectedBucketKey(null);
    if (nextPeriod === "month" || nextPeriod === "30d") {
      setGranularity("daily");
    } else if (nextPeriod === "all" || nextPeriod === "year" || nextPeriod === "90d") {
      setGranularity("monthly");
    }
  };

  const dateBounds = useMemo((): { from: string | null; to: string } => {
    if (period === "all") {
      return { from: null, to: todayIst };
    }
    if (period === "month") {
      return { from: `${todayIst.slice(0, 7)}-01`, to: todayIst };
    }
    if (period === "30d") {
      return { from: addDaysToIso(todayIst, -29), to: todayIst };
    }
    if (period === "90d") {
      return { from: addDaysToIso(todayIst, -89), to: todayIst };
    }
    if (period === "year") {
      return { from: `${todayIst.slice(0, 4)}-01-01`, to: todayIst };
    }
    return {
      from: customFrom || null,
      to: customTo || todayIst,
    };
  }, [period, todayIst, customFrom, customTo]);

  const periodOrders = useMemo(() => {
    return data.orders.filter((o) => {
      if (dateBounds.from && o.effectiveIstDate < dateBounds.from) return false;
      if (dateBounds.to && o.effectiveIstDate > dateBounds.to) return false;
      return true;
    });
  }, [data.orders, dateBounds]);

  const periodPaidOrders = useMemo(
    () => periodOrders.filter((o) => o.paymentStatus === "paid"),
    [periodOrders]
  );

  const periodStats = useMemo(() => {
    const paidRevenueInr = periodPaidOrders.reduce((s, o) => s + o.totalInr, 0);
    const paidSubtotalInr = periodPaidOrders.reduce((s, o) => s + o.subtotalInr, 0);
    const paidDiscountInr = periodPaidOrders.reduce((s, o) => s + o.discountInr, 0);
    const paidShippingInr = periodPaidOrders.reduce((s, o) => s + o.shippingInr, 0);
    const paidOrdersCount = periodPaidOrders.length;
    const aovInr = paidOrdersCount ? Math.round(paidRevenueInr / paidOrdersCount) : 0;

    const refundedOrders = periodOrders.filter(
      (o) =>
        o.paymentStatus === "refunded" || o.paymentStatus === "partially_refunded"
    );
    const pendingOrders = periodOrders.filter((o) => o.paymentStatus === "pending");
    const couponOrdersCount = periodPaidOrders.filter((o) => Boolean(o.couponCode)).length;

    return {
      paidRevenueInr,
      paidSubtotalInr,
      paidDiscountInr,
      paidShippingInr,
      paidOrdersCount,
      aovInr,
      refundedRevenueInr: refundedOrders.reduce((s, o) => s + o.totalInr, 0),
      refundedCount: refundedOrders.length,
      pendingRevenueInr: pendingOrders.reduce((s, o) => s + o.totalInr, 0),
      pendingCount: pendingOrders.length,
      couponOrdersCount,
    };
  }, [periodOrders, periodPaidOrders]);

  const firstOrderDate = data.summary.firstOrderDate;

  const chartBuckets = useMemo((): RevenueBucket[] => {
    const emptyBucketStats = {
      paidOrders: 0,
      subtotalInr: 0,
      discountInr: 0,
      shippingInr: 0,
      revenueInr: 0,
    };
    const map = new Map<string, typeof emptyBucketStats>();

    const keyForOrder = (o: RevenueOrderRow) => {
      if (granularity === "yearly") return o.effectiveIstDate.slice(0, 4);
      if (granularity === "monthly") return o.effectiveIstDate.slice(0, 7);
      return o.effectiveIstDate;
    };

    for (const o of periodPaidOrders) {
      const k = keyForOrder(o);
      const cur = map.get(k) || { ...emptyBucketStats };
      cur.paidOrders += 1;
      cur.subtotalInr += o.subtotalInr;
      cur.discountInr += o.discountInr;
      cur.shippingInr += o.shippingInr;
      cur.revenueInr += o.totalInr;
      map.set(k, cur);
    }

    const toBucket = (key: string, label: string, shortLabel: string): RevenueBucket => {
      const v = map.get(key) || emptyBucketStats;
      return {
        key,
        label,
        shortLabel,
        ...v,
        aovInr: v.paidOrders ? Math.round(v.revenueInr / v.paidOrders) : 0,
      };
    };

    let orderedKeys: string[] = [];

    if (granularity === "yearly") {
      const years = new Set<string>(Array.from(map.keys()));
      years.add(todayIst.slice(0, 4));
      if (period === "all" && firstOrderDate) {
        const startY = Number(firstOrderDate.slice(0, 4));
        const endY = Number(todayIst.slice(0, 4));
        for (let y = startY; y <= endY; y++) years.add(String(y));
      }
      orderedKeys = Array.from(years).sort();
      return orderedKeys.map((k) => toBucket(k, k, k));
    }

    if (granularity === "monthly") {
      const startMonth =
        dateBounds.from?.slice(0, 7) ||
        firstOrderDate?.slice(0, 7) ||
        todayIst.slice(0, 7);
      const endMonth = dateBounds.to.slice(0, 7) || todayIst.slice(0, 7);
      orderedKeys = enumerateMonths(startMonth, endMonth);
      if (orderedKeys.length === 0) {
        orderedKeys = [todayIst.slice(0, 7)];
      }
      return orderedKeys.map((k) =>
        toBucket(k, formatMonthLabel(k), formatMonthShort(k))
      );
    }

    // Daily buckets
    const fallbackStart =
      dateBounds.from ||
      firstOrderDate ||
      addDaysToIso(todayIst, -29);
    const endDay = dateBounds.to || todayIst;
    const totalDaysDiff =
      Math.round(
        (new Date(`${endDay}T00:00:00Z`).getTime() -
          new Date(`${fallbackStart}T00:00:00Z`).getTime()) /
          86_400_000
      ) + 1;

    if (totalDaysDiff > 0 && totalDaysDiff <= 120) {
      for (let i = 0; i < totalDaysDiff; i++) {
        orderedKeys.push(addDaysToIso(fallbackStart, i));
      }
    } else {
      orderedKeys = Array.from(map.keys()).sort();
      if (orderedKeys.length === 0) {
        for (let i = 13; i >= 0; i--) {
          orderedKeys.push(addDaysToIso(todayIst, -i));
        }
      }
    }

    return orderedKeys.map((k) => {
      const lbl = formatDayLabel(k);
      return toBucket(k, lbl, lbl);
    });
  }, [
    periodPaidOrders,
    granularity,
    todayIst,
    period,
    firstOrderDate,
    dateBounds,
  ]);

  const maxBucketRev = useMemo(
    () => Math.max(1, ...chartBuckets.map((b) => b.revenueInr)),
    [chartBuckets]
  );

  const activeBucket = useMemo(() => {
    if (selectedBucketKey) {
      const found = chartBuckets.find((b) => b.key === selectedBucketKey);
      if (found) return found;
    }
    return [...chartBuckets].reverse().find((b) => b.revenueInr > 0) || chartBuckets[chartBuckets.length - 1] || null;
  }, [selectedBucketKey, chartBuckets]);

  const tableBuckets = useMemo(() => [...chartBuckets].reverse(), [chartBuckets]);

  const paymentMethodRows = useMemo(() => {
    const map = new Map<string, { method: string; orders: number; revenueInr: number }>();
    for (const o of periodPaidOrders) {
      const cur = map.get(o.paymentMethod) || {
        method: o.paymentMethod,
        orders: 0,
        revenueInr: 0,
      };
      cur.orders += 1;
      cur.revenueInr += o.totalInr;
      map.set(o.paymentMethod, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.revenueInr - a.revenueInr);
  }, [periodPaidOrders]);

  const couponRows = useMemo(() => {
    const map = new Map<
      string,
      { code: string; uses: number; discountInr: number; revenueInr: number }
    >();
    for (const o of periodPaidOrders) {
      if (!o.couponCode) continue;
      const cur = map.get(o.couponCode) || {
        code: o.couponCode,
        uses: 0,
        discountInr: 0,
        revenueInr: 0,
      };
      cur.uses += 1;
      cur.discountInr += o.discountInr;
      cur.revenueInr += o.totalInr;
      map.set(o.couponCode, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.revenueInr - a.revenueInr);
  }, [periodPaidOrders]);

  const filteredLedgerOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return periodOrders.filter((o) => {
      if (ledgerStatus === "paid" && o.paymentStatus !== "paid") return false;
      if (
        ledgerStatus === "refunded" &&
        o.paymentStatus !== "refunded" &&
        o.paymentStatus !== "partially_refunded"
      ) {
        return false;
      }
      if (ledgerStatus === "pending" && o.paymentStatus !== "pending") return false;
      if (ledgerStatus === "failed" && o.paymentStatus !== "failed") return false;

      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        (o.couponCode || "").toLowerCase().includes(q) ||
        o.itemsSummary.toLowerCase().includes(q)
      );
    });
  }, [periodOrders, ledgerStatus, search]);

  const exportLedgerCsv = () => {
    const headers = [
      "Order Number",
      "Date (IST)",
      "Customer",
      "Email",
      "Items",
      "Item Count",
      "Subtotal INR",
      "Discount INR",
      "Shipping INR",
      "Total INR",
      "Coupon",
      "Payment Method",
      "Payment Status",
      "Fulfillment Status",
    ];
    const rows = filteredLedgerOrders.map((o) => [
      o.orderNumber,
      o.effectiveIstDate,
      o.customerName,
      o.customerEmail,
      o.itemsSummary,
      o.itemsCount,
      o.subtotalInr,
      o.discountInr,
      o.shippingInr,
      o.totalInr,
      o.couponCode || "",
      o.paymentMethod,
      o.paymentStatus,
      o.fulfillmentStatus,
    ]);
    const csv = [headers, ...rows]
      .map((line) => line.map(escapeCsvCell).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nohara-revenue-${period}-${todayIst}.csv`;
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
            NOHARA FINANCIAL LEDGER
          </p>
          <h1 className="font-editorial heading-3 sm:heading-2 text-[#141211] mt-1">
            All-Time Revenue Breakdown
          </h1>
          <p className="caption-5 sm:caption-2 text-[#5C554F] mt-1">
            {adminEmail ? `${adminEmail} · ` : ""}
            {data.summary.firstOrderDate
              ? `Records from ${formatDayLabel(data.summary.firstOrderDate)} ${data.summary.firstOrderDate.slice(0, 4)} to present`
              : "No orders recorded yet"}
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
            onClick={exportLedgerCsv}
            disabled={filteredLedgerOrders.length === 0}
            className="btn-main button-sm justify-center disabled:opacity-45"
          >
            <DownloadSimple size={15} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {refreshError && (
        <div className="p-3 rounded-xl bg-[#FBECEC] border border-[#E8BFC2] text-xs text-[#8B1A22]">
          {refreshError}
        </div>
      )}

      {/* Period & Chart Controls */}
      <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {PERIOD_OPTIONS.map((opt) => {
              const active = period === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectPeriod(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#42050A] border-[#42050A] text-[#FAF7F2]"
                      : "bg-[#FFFFFF] border-[#E6DDD1] text-[#141211] hover:border-[#42050A]/50"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] uppercase tracking-wider text-[#5C554F] mr-1">
              Group by:
            </span>
            {(["daily", "monthly", "yearly"] as Granularity[]).map((g) => {
              const active = granularity === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setGranularity(g);
                    setSelectedBucketKey(null);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#42050A] border-[#42050A] text-[#FAF7F2]"
                      : "bg-[#FFFFFF] border-[#D4C8B8] text-[#5C554F] hover:text-[#141211]"
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>

        {period === "custom" && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E6DDD1] text-xs">
            <label className="flex items-center gap-2 text-[#5C554F]">
              <span>From:</span>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-[#141211] font-numeric"
              />
            </label>
            <label className="flex items-center gap-2 text-[#5C554F]">
              <span>To:</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-[#141211] font-numeric"
              />
            </label>
          </div>
        )}
      </div>

      {/* Period Financial KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-[#42050A] text-[#FAF7F2] border border-[#5B0A12]">
          <p className="text-[11px] uppercase tracking-wider text-[#DFBE8E]">
            Collected Paid Revenue
          </p>
          <p className="font-numeric text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
            {formatInr(periodStats.paidRevenueInr)}
          </p>
          <p className="text-[11px] text-[#EFE6D8]/80 mt-1">
            {periodStats.paidOrdersCount} paid orders
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            Product Sales (Subtotal)
          </p>
          <p className="font-numeric text-2xl sm:text-3xl font-semibold tracking-tight text-[#141211] mt-1">
            {formatInr(periodStats.paidSubtotalInr)}
          </p>
          <p className="text-[11px] text-[#5C554F] mt-1">
            Shipping collected {formatInr(periodStats.paidShippingInr)}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            Coupon Discounts
          </p>
          <p className="font-numeric text-2xl sm:text-3xl font-semibold tracking-tight text-[#141211] mt-1">
            {formatInr(periodStats.paidDiscountInr)}
          </p>
          <p className="text-[11px] text-[#5C554F] mt-1">
            {periodStats.couponOrdersCount} discounted orders
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            Avg Order Value
          </p>
          <p className="font-numeric text-2xl sm:text-3xl font-semibold tracking-tight text-[#141211] mt-1">
            {formatInr(periodStats.aovInr)}
          </p>
          <p className="text-[11px] text-[#5C554F] mt-1">
            {periodStats.refundedCount} refunded · {periodStats.pendingCount} pending
          </p>
        </div>
      </div>

      {/* Revenue Timeline Chart */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-editorial heading-5 text-[#141211]">
              {granularity === "yearly"
                ? "Yearly"
                : granularity === "monthly"
                  ? "Monthly"
                  : "Daily"}{" "}
              Revenue Timeline
            </h2>
            <p className="caption-5 text-[#5C554F]">
              Tap or click any bar to inspect exact period figures
            </p>
          </div>

          {activeBucket && (
            <div className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E6DDD1] text-xs flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-semibold text-[#141211]">
                {activeBucket.label}:
              </span>
              <span className="font-numeric font-semibold text-[#42050A]">
                {formatInr(activeBucket.revenueInr)}
              </span>
              <span className="text-[#5C554F]">
                {activeBucket.paidOrders} paid orders · Avg{" "}
                {formatInr(activeBucket.aovInr)}
              </span>
              {activeBucket.discountInr > 0 && (
                <span className="text-[#5C554F]">
                  Discounts {formatInr(activeBucket.discountInr)}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <div
            style={{
              minWidth: `${Math.max(440, chartBuckets.length * 28)}px`,
            }}
            className="h-56 flex items-end gap-1.5 sm:gap-2 pt-6 pb-2 border-b border-[#E8E2D9]"
          >
            {chartBuckets.map((bucket) => {
              const pct = Math.max(4, Math.round((bucket.revenueInr / maxBucketRev) * 100));
              const isSelected = activeBucket?.key === bucket.key;
              return (
                <button
                  key={bucket.key}
                  type="button"
                  onClick={() => setSelectedBucketKey(bucket.key)}
                  className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group cursor-pointer focus:outline-none"
                  title={`${bucket.label}: ${formatInr(bucket.revenueInr)} (${bucket.paidOrders} orders)`}
                >
                  <span
                    className={`text-[10px] font-numeric whitespace-nowrap transition-opacity ${
                      isSelected
                        ? "opacity-100 text-[#42050A] font-semibold"
                        : "opacity-0 group-hover:opacity-100 text-[#5C554F]"
                    }`}
                  >
                    {bucket.revenueInr > 0 ? formatInr(bucket.revenueInr) : "₹0"}
                  </span>
                  <div
                    style={{ height: `${bucket.revenueInr > 0 ? pct : 3}%` }}
                    className={`w-full rounded-t transition-all ${
                      bucket.revenueInr > 0
                        ? isSelected
                          ? "bg-[#6D1018] ring-2 ring-[#DFBE8E]"
                          : "bg-[#42050A] group-hover:bg-[#6D1018]"
                        : isSelected
                          ? "bg-[#DFBE8E]"
                          : "bg-[#EFE6D8]"
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <div
            style={{
              minWidth: `${Math.max(440, chartBuckets.length * 28)}px`,
            }}
            className="flex gap-1.5 sm:gap-2 pt-1.5"
          >
            {chartBuckets.map((bucket, idx) => {
              const step = chartBuckets.length > 24 ? 3 : chartBuckets.length > 14 ? 2 : 1;
              return (
                <span
                  key={bucket.key}
                  className="flex-1 text-center text-[10px] text-[#827A73] truncate"
                >
                  {idx % step === 0 ? bucket.shortLabel : ""}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Period Table & Payment / Coupon Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1]">
          <h2 className="font-editorial heading-5 text-[#141211] mb-3">
            Period-by-Period Summary
          </h2>
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="sticky top-0 bg-[#FFFFFF]">
                <tr className="border-b border-[#E8E2D9] text-[#5C554F] text-[11px] uppercase">
                  <th className="py-2 pr-2">Period</th>
                  <th className="py-2 px-2 text-right">Orders</th>
                  <th className="py-2 px-2 text-right">Subtotal</th>
                  <th className="py-2 px-2 text-right">Discounts</th>
                  <th className="py-2 px-2 text-right">Shipping</th>
                  <th className="py-2 pl-2 text-right">Paid Revenue</th>
                </tr>
              </thead>
              <tbody>
                {tableBuckets.map((b) => (
                  <tr
                    key={b.key}
                    className="border-b border-[#F3ECE1] last:border-0 hover:bg-[#FAF7F2]"
                  >
                    <td className="py-2.5 pr-2 font-medium text-[#141211] whitespace-nowrap">
                      {b.label}
                    </td>
                    <td className="py-2.5 px-2 text-right font-numeric">
                      {b.paidOrders}
                    </td>
                    <td className="py-2.5 px-2 text-right font-numeric text-[#5C554F]">
                      {formatInr(b.subtotalInr)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-numeric text-[#8B1A22]">
                      {b.discountInr > 0 ? `-${formatInr(b.discountInr)}` : "₹0"}
                    </td>
                    <td className="py-2.5 px-2 text-right font-numeric text-[#5C554F]">
                      {formatInr(b.shippingInr)}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-numeric font-semibold text-[#42050A]">
                      {formatInr(b.revenueInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Payment Methods */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1]">
            <h2 className="font-editorial heading-5 text-[#141211] mb-3">
              Payment Methods (Paid Orders)
            </h2>
            {paymentMethodRows.length === 0 ? (
              <p className="text-xs text-[#5C554F]">
                No paid transactions in this period.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {paymentMethodRows.map((pm) => {
                  const share =
                    periodStats.paidRevenueInr > 0
                      ? Math.round((pm.revenueInr / periodStats.paidRevenueInr) * 100)
                      : 0;
                  return (
                    <div key={pm.method} className="flex flex-col gap-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#141211]">
                          {pm.method}{" "}
                          <span className="text-[#5C554F]">
                            ({pm.orders} orders)
                          </span>
                        </span>
                        <span className="font-numeric font-semibold text-[#42050A]">
                          {formatInr(pm.revenueInr)} ({share}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#EFE6D8] overflow-hidden">
                        <div
                          style={{ width: `${Math.max(4, share)}%` }}
                          className="h-full rounded-full bg-[#42050A]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Coupon Performance */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1]">
            <h2 className="font-editorial heading-5 text-[#141211] mb-3">
              Coupon Impact Breakdown
            </h2>
            {couponRows.length === 0 ? (
              <p className="text-xs text-[#5C554F]">
                No promo codes used on paid orders in this period.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {couponRows.map((c) => (
                  <div
                    key={c.code}
                    className="p-2.5 rounded-lg bg-[#FFFFFF] border border-[#E8E2D9] flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-mono font-semibold text-[#141211]">
                        {c.code}
                      </p>
                      <p className="text-[#5C554F]">
                        {c.uses} paid orders · Saved {formatInr(c.discountInr)}
                      </p>
                    </div>
                    <span className="font-numeric font-semibold text-[#42050A] shrink-0">
                      {formatInr(c.revenueInr)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full Revenue Orders Ledger */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1] flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial heading-5 text-[#141211]">
              Detailed Order Ledger ({filteredLedgerOrders.length})
            </h2>
            <p className="caption-5 text-[#5C554F]">
              Every order inside the selected date window
            </p>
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
                placeholder="Order #, customer, coupon..."
                className="w-full sm:w-64 pl-8 pr-3 py-1.5 rounded-lg border border-[#D4C8B8] bg-[#FAF7F2]/50 text-xs focus:bg-[#FFFFFF] focus-ring"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["all", "paid", "refunded", "pending", "failed"] as LedgerStatusFilter[]).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setLedgerStatus(st)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium capitalize border transition-colors cursor-pointer ${
                      ledgerStatus === st
                        ? "bg-[#42050A] border-[#42050A] text-[#FAF7F2]"
                        : "bg-[#FAF7F2] border-[#E6DDD1] text-[#5C554F]"
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        {filteredLedgerOrders.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5C554F] bg-[#FAF7F2] rounded-xl border border-[#E6DDD1]">
            No orders match the selected filters.
          </div>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="flex flex-col gap-3 md:hidden">
              {filteredLedgerOrders.map((o) => (
                <div
                  key={o.id}
                  className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-numeric font-semibold text-sm text-[#141211]">
                        {o.orderNumber}
                      </p>
                      <p className="text-xs text-[#5C554F]">
                        {o.customerName} · {o.effectiveIstDate}
                      </p>
                    </div>
                    <span className="font-numeric font-semibold text-sm text-[#42050A]">
                      {formatInr(o.totalInr)}
                    </span>
                  </div>
                  <p className="text-xs text-[#5C554F] line-clamp-2">
                    {o.itemsSummary}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded-full border capitalize ${paymentBadgeClass(
                        o.paymentStatus
                      )}`}
                    >
                      {o.paymentStatus.replace("_", " ")}
                    </span>
                    <span className="text-[#5C554F]">
                      {o.paymentMethod}
                      {o.couponCode ? ` · ${o.couponCode}` : ""}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E8E2D9] text-[#5C554F] text-[11px] uppercase">
                    <th className="py-2.5 pr-3">Order</th>
                    <th className="py-2.5 px-3">Date (IST)</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Method</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Subtotal</th>
                    <th className="py-2.5 px-3 text-right">Discount</th>
                    <th className="py-2.5 px-3 text-right">Shipping</th>
                    <th className="py-2.5 pl-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLedgerOrders.map((o) => (
                    <tr
                      key={o.id}
                      className="border-b border-[#F3ECE1] last:border-0 hover:bg-[#FAF7F2]/70"
                    >
                      <td className="py-3 pr-3 align-top">
                        <p className="font-numeric font-semibold text-[#141211]">
                          {o.orderNumber}
                        </p>
                        <p className="text-[11px] text-[#827A73] max-w-[220px] truncate">
                          {o.itemsSummary}
                        </p>
                      </td>
                      <td className="py-3 px-3 font-numeric text-xs text-[#5C554F] whitespace-nowrap align-top">
                        {o.effectiveIstDate}
                      </td>
                      <td className="py-3 px-3 align-top">
                        <p className="font-medium text-[#141211]">
                          {o.customerName}
                        </p>
                        <p className="text-[11px] text-[#827A73]">
                          {o.customerEmail}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-xs text-[#5C554F] align-top whitespace-nowrap">
                        {o.paymentMethod}
                        {o.couponCode && (
                          <span className="block text-[11px] font-mono text-[#42050A]">
                            {o.couponCode}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 align-top">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full border text-[11px] capitalize ${paymentBadgeClass(
                            o.paymentStatus
                          )}`}
                        >
                          {o.paymentStatus.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-numeric text-[#5C554F] align-top">
                        {formatInr(o.subtotalInr)}
                      </td>
                      <td className="py-3 px-3 text-right font-numeric text-[#8B1A22] align-top">
                        {o.discountInr > 0 ? `-${formatInr(o.discountInr)}` : "₹0"}
                      </td>
                      <td className="py-3 px-3 text-right font-numeric text-[#5C554F] align-top">
                        {formatInr(o.shippingInr)}
                      </td>
                      <td className="py-3 pl-3 text-right font-numeric font-semibold text-[#42050A] align-top">
                        {formatInr(o.totalInr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
