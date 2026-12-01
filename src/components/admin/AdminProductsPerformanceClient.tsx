"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowsClockwise,
  ArrowUpRight,
  CaretDown,
  CaretUp,
  DownloadSimple,
  MagnifyingGlass,
  Star,
} from "@phosphor-icons/react";
import {
  escapeCsvCell,
  toIstDateIso,
  type AdminProductsPerformancePayload,
  type AnalyticsRangeKey,
  type ProductPerformanceRow,
} from "@/lib/admin-analytics-shared";
import { ALL_SIZES, formatInr } from "@/lib/types";

type SortField =
  | "revenue"
  | "units"
  | "views"
  | "bag"
  | "wishlist"
  | "conversion"
  | "rating"
  | "stock";

type ProductFilter = "all" | "active" | "low_stock" | "zero_sales";

const RANGE_OPTIONS: Array<{ id: AnalyticsRangeKey; label: string }> = [
  { id: "all", label: "All Time" },
  { id: "month", label: "This Month" },
  { id: "30d", label: "Last 30 Days" },
  { id: "90d", label: "Last 90 Days" },
  { id: "year", label: "This Year" },
];

export function AdminProductsPerformanceClient({
  initialData,
  adminEmail,
}: {
  initialData: AdminProductsPerformancePayload;
  adminEmail: string | null;
}) {
  const [data, setData] = useState<AdminProductsPerformancePayload>(initialData);
  const [range, setRange] = useState<AnalyticsRangeKey>(initialData.range);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<ProductFilter>("all");
  const [sortBy, setSortBy] = useState<SortField>("revenue");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);

  const loadRange = async (targetRange: AnalyticsRangeKey) => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/admin/products-performance?range=${encodeURIComponent(targetRange)}`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMsg(j.error || "Could not load product performance.");
      } else {
        const payload = (await res.json()) as AdminProductsPerformancePayload;
        setData(payload);
        setRange(payload.range);
      }
    } catch {
      setErrorMsg("Network error while loading product performance.");
    } finally {
      setLoading(false);
    }
  };

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortBy(field);
      setSortDir("desc");
    }
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data.products.filter((p) => {
      if (filterMode === "active" && !p.isActive) return false;
      if (
        filterMode === "low_stock" &&
        !(p.isCatalogProduct && p.isActive && p.lowStockSizes.length > 0)
      ) {
        return false;
      }
      if (filterMode === "zero_sales" && p.unitsSold > 0) return false;

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });

    const metricFor = (p: ProductPerformanceRow): number => {
      switch (sortBy) {
        case "revenue":
          return p.revenueInr;
        case "units":
          return p.unitsSold;
        case "views":
          return p.views;
        case "bag":
          return p.addToBagCount;
        case "wishlist":
          return p.wishlistAdds;
        case "conversion":
          return p.conversionRate;
        case "rating":
          return p.averageRating;
        case "stock":
          return p.totalStock;
      }
    };

    list.sort((a, b) => {
      const diff = metricFor(a) - metricFor(b);
      if (diff !== 0) {
        return sortDir === "desc" ? -diff : diff;
      }
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [data.products, search, filterMode, sortBy, sortDir]);

  const maxRevenue = useMemo(
    () => Math.max(1, ...data.products.map((p) => p.revenueInr)),
    [data.products]
  );

  const exportCsv = () => {
    const headers = [
      "Product",
      "Slug",
      "Category",
      "Status",
      "Price INR",
      "Views",
      "Add To Bag",
      "View to Bag %",
      "Wishlist Adds",
      "Buy Now Clicks",
      "Paid Orders",
      "Units Sold",
      "Pending Units",
      "Refunded Units",
      "Revenue INR",
      "Avg Selling Price INR",
      "View to Order Conv %",
      "Average Rating",
      "Review Count",
      "Live Stock",
      ...ALL_SIZES.map((s) => `${s} Sold`),
    ];

    const rows = filteredProducts.map((p) => [
      p.name,
      p.slug,
      p.category,
      p.isCatalogProduct ? (p.isActive ? "Active" : "Hidden") : "Archived",
      p.priceInr,
      p.views,
      p.addToBagCount,
      p.viewToBagRate,
      p.wishlistAdds,
      p.buyNowClicks,
      p.ordersCount,
      p.unitsSold,
      p.pendingUnits,
      p.refundedUnits,
      p.revenueInr,
      p.avgSellingPriceInr,
      p.conversionRate,
      p.averageRating,
      p.reviewCount,
      p.totalStock,
      ...ALL_SIZES.map((s) => p.sizeUnitsSold[s] ?? 0),
    ]);

    const csv = [headers, ...rows]
      .map((line) => line.map(escapeCsvCell).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nohara-product-performance-${range}-${toIstDateIso(
      new Date().toISOString()
    )}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderSortIcon = (field: SortField) => {
    if (sortBy !== field) return null;
    return sortDir === "desc" ? (
      <CaretDown size={11} weight="bold" className="inline ml-0.5" />
    ) : (
      <CaretUp size={11} weight="bold" className="inline ml-0.5" />
    );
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
            NOHARA MERCHANDISING INTELLIGENCE
          </p>
          <h1 className="font-editorial heading-3 sm:heading-2 text-[#141211] mt-1">
            All Products Performance
          </h1>
          <p className="caption-5 sm:caption-2 text-[#5C554F] mt-1">
            {adminEmail ? `${adminEmail} · ` : ""}
            Views, add-to-bag engagement, conversion, size demand & stock across every silhouette
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex gap-2">
          <button
            type="button"
            onClick={() => loadRange(range)}
            disabled={loading}
            className="btn-secondary button-sm justify-center"
          >
            <ArrowsClockwise
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            <span>{loading ? "Loading..." : "Refresh"}</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredProducts.length === 0}
            className="btn-main button-sm justify-center disabled:opacity-45"
          >
            <DownloadSimple size={15} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-[#FBECEC] border border-[#E8BFC2] text-xs text-[#8B1A22]">
          {errorMsg}
        </div>
      )}

      {/* Range & Filters Bar */}
      <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {RANGE_OPTIONS.map((opt) => {
              const active = range === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={loading}
                  onClick={() => loadRange(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer disabled:opacity-50 ${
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
                placeholder="Search silhouette or category..."
                className="w-full sm:w-64 pl-8 pr-3 py-1.5 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-xs focus-ring"
              />
            </div>

            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value as ProductFilter)}
              className="px-3 py-1.5 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-xs text-[#141211]"
            >
              <option value="all">All Products ({data.products.length})</option>
              <option value="active">Active Only</option>
              <option value="low_stock">
                Low Stock ({data.summary.lowStockProductsCount})
              </option>
              <option value="zero_sales">
                Zero Paid Sales ({data.summary.zeroSalesProductsCount})
              </option>
            </select>
          </div>
        </div>

        {/* Mobile Sort selector */}
        <div className="flex items-center justify-between gap-2 md:hidden pt-2 border-t border-[#E6DDD1] text-xs">
          <span className="text-[#5C554F]">Sort by:</span>
          <div className="flex items-center gap-1.5">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              className="px-2.5 py-1 rounded-md border border-[#D4C8B8] bg-[#FFFFFF] text-xs"
            >
              <option value="revenue">Revenue</option>
              <option value="units">Units Sold</option>
              <option value="views">Views</option>
              <option value="bag">Added to Bag</option>
              <option value="wishlist">Wishlists</option>
              <option value="conversion">Conversion %</option>
              <option value="rating">Customer Rating</option>
              <option value="stock">Live Stock</option>
            </select>
            <button
              type="button"
              onClick={() => setSortDir((d) => (d === "desc" ? "asc" : "desc"))}
              className="px-2.5 py-1 rounded-md border border-[#D4C8B8] bg-[#FFFFFF] text-xs"
            >
              {sortDir === "desc" ? "High → Low" : "Low → High"}
            </button>
          </div>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-[#42050A] text-[#FAF7F2] border border-[#5B0A12]">
          <p className="text-[11px] uppercase tracking-wider text-[#DFBE8E]">
            Total Product Revenue
          </p>
          <p className="font-numeric text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
            {formatInr(data.summary.totalRevenueInr)}
          </p>
          <p className="text-[11px] text-[#EFE6D8]/80 mt-1">
            {data.summary.totalUnitsSold} paid units sold
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            Catalog Silhouettes
          </p>
          <p className="font-numeric text-2xl sm:text-3xl font-semibold tracking-tight text-[#141211] mt-1">
            {data.summary.totalProductsCount}
          </p>
          <p className="text-[11px] text-[#5C554F] mt-1">
            {data.summary.activeProductsCount} active ·{" "}
            {data.summary.zeroSalesProductsCount} zero sales
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            Product Views
          </p>
          <p className="font-numeric text-2xl sm:text-3xl font-semibold tracking-tight text-[#141211] mt-1">
            {data.summary.totalViews}
          </p>
          <p className="text-[11px] text-[#5C554F] mt-1">
            {data.summary.totalAddToBags} bag adds ·{" "}
            {data.summary.totalWishlistAdds} wishlists
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C554F]">
            View-to-Order Conv %
          </p>
          <p className="font-numeric text-2xl sm:text-3xl font-semibold tracking-tight text-[#141211] mt-1">
            {data.summary.avgConversionRate}%
          </p>
          <p className="text-[11px] text-[#8B1A22] mt-1">
            {data.summary.lowStockProductsCount} active products low stock
          </p>
        </div>
      </div>

      {/* Products Performance List */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1]">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-editorial heading-5 text-[#141211]">
              Silhouette-by-Silhouette Breakdown ({filteredProducts.length})
            </h2>
            <p className="caption-5 text-[#5C554F]">
              Click any column header to sort or inspect size-level demand & stock
            </p>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5C554F] bg-[#FAF7F2] rounded-xl border border-[#E6DDD1]">
            No products match your filter criteria.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="flex flex-col gap-3 md:hidden">
              {filteredProducts.map((p) => {
                const isExpanded = expandedSlug === p.slug;
                const revPct =
                  p.revenueInr > 0
                    ? Math.max(4, Math.round((p.revenueInr / maxRevenue) * 100))
                    : 0;
                return (
                  <div
                    key={p.slug}
                    className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-3"
                  >
                    <div className="flex gap-3 items-start">
                      <div className="relative w-14 h-16 rounded-lg overflow-hidden shrink-0 bg-[#FFFFFF] border border-[#E6DDD1]">
                        {p.primaryImage && (
                          <Image
                            src={p.primaryImage}
                            alt={p.name}
                            fill
                            sizes="64px"
                            className="object-contain"
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] uppercase tracking-wider text-[#5C554F] truncate">
                            {p.category}
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                              p.isCatalogProduct
                                ? p.isActive
                                  ? "bg-[#E7F2E8] text-[#2F5D3A]"
                                  : "bg-[#FBECEC] text-[#8B1A22]"
                                : "bg-[#EFE6D8] text-[#5C554F]"
                            }`}
                          >
                            {p.isCatalogProduct
                              ? p.isActive
                                ? "Active"
                                : "Hidden"
                              : "Archived"}
                          </span>
                        </div>
                        <p className="font-medium text-sm text-[#141211] truncate mt-0.5">
                          {p.name}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-1">
                          <span className="font-numeric font-semibold text-sm text-[#42050A]">
                            {formatInr(p.revenueInr)}
                          </span>
                          <span className="text-xs font-numeric text-[#5C554F]">
                            {p.unitsSold} sold
                          </span>
                        </div>
                        {revPct > 0 && (
                          <div className="h-1.5 w-full rounded-full bg-[#EFE6D8] mt-1.5 overflow-hidden">
                            <div
                              style={{ width: `${revPct}%` }}
                              className="h-full rounded-full bg-[#42050A]"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 text-center bg-[#FFFFFF] p-2 rounded-lg border border-[#E8E2D9] text-[11px]">
                      <div>
                        <p className="text-[#827A73]">Views</p>
                        <p className="font-numeric font-semibold text-[#141211]">
                          {p.views}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#827A73]">Bag Adds</p>
                        <p className="font-numeric font-semibold text-[#141211]">
                          {p.addToBagCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#827A73]">Conv %</p>
                        <p className="font-numeric font-semibold text-[#141211]">
                          {p.conversionRate}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[#827A73]">Stock</p>
                        <p
                          className={`font-numeric font-semibold ${
                            p.lowStockSizes.length > 0 && p.isActive
                              ? "text-[#8B1A22]"
                              : "text-[#141211]"
                          }`}
                        >
                          {p.totalStock}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSlug(isExpanded ? null : p.slug)
                        }
                        className="text-[#42050A] font-medium hover:underline cursor-pointer"
                      >
                        {isExpanded ? "Hide Size Matrix" : "View Size Matrix"}
                      </button>
                      {p.isCatalogProduct && (
                        <Link
                          href={`/products/${p.slug}`}
                          className="inline-flex items-center gap-1 text-[#5C554F] hover:text-[#42050A]"
                        >
                          <span>Product Page</span>
                          <ArrowUpRight size={12} />
                        </Link>
                      )}
                    </div>

                    {isExpanded && <SizeMatrixDetail product={p} />}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E8E2D9] text-[#5C554F] text-[11px] uppercase">
                    <th className="py-2.5 pr-3">Product</th>
                    <th className="py-2.5 px-2 text-right">Price</th>
                    <th className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort("views")}
                        className="hover:text-[#141211] uppercase cursor-pointer"
                      >
                        Views{renderSortIcon("views")}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort("bag")}
                        className="hover:text-[#141211] uppercase cursor-pointer"
                      >
                        Bag Adds{renderSortIcon("bag")}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort("wishlist")}
                        className="hover:text-[#141211] uppercase cursor-pointer"
                      >
                        Wishlists{renderSortIcon("wishlist")}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort("units")}
                        className="hover:text-[#141211] uppercase cursor-pointer"
                      >
                        Units Sold{renderSortIcon("units")}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort("revenue")}
                        className="hover:text-[#141211] uppercase cursor-pointer"
                      >
                        Revenue{renderSortIcon("revenue")}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort("conversion")}
                        className="hover:text-[#141211] uppercase cursor-pointer"
                      >
                        Conv %{renderSortIcon("conversion")}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort("rating")}
                        className="hover:text-[#141211] uppercase cursor-pointer"
                      >
                        Rating{renderSortIcon("rating")}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort("stock")}
                        className="hover:text-[#141211] uppercase cursor-pointer"
                      >
                        Stock{renderSortIcon("stock")}
                      </button>
                    </th>
                    <th className="py-2.5 pl-2 text-right">Sizes</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((p) => {
                    const isExpanded = expandedSlug === p.slug;
                    const revPct =
                      p.revenueInr > 0
                        ? Math.max(4, Math.round((p.revenueInr / maxRevenue) * 100))
                        : 0;
                    return (
                      <React.Fragment key={p.slug}>
                        <tr className="border-b border-[#F3ECE1] hover:bg-[#FAF7F2]/70">
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-3">
                              <div className="relative w-11 h-14 rounded-lg overflow-hidden shrink-0 bg-[#FAF7F2] border border-[#E6DDD1]">
                                {p.primaryImage && (
                                  <Image
                                    src={p.primaryImage}
                                    alt={p.name}
                                    fill
                                    sizes="48px"
                                    className="object-contain"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-medium text-[#141211] truncate max-w-[200px]">
                                    {p.name}
                                  </span>
                                  <span
                                    className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                                      p.isCatalogProduct
                                        ? p.isActive
                                          ? "bg-[#E7F2E8] text-[#2F5D3A]"
                                          : "bg-[#FBECEC] text-[#8B1A22]"
                                        : "bg-[#EFE6D8] text-[#5C554F]"
                                    }`}
                                  >
                                    {p.isCatalogProduct
                                      ? p.isActive
                                        ? "Active"
                                        : "Hidden"
                                      : "Archived"}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#827A73]">
                                  {p.category}
                                  {p.isCatalogProduct && (
                                    <>
                                      {" · "}
                                      <Link
                                        href={`/products/${p.slug}`}
                                        className="text-[#42050A] hover:underline"
                                      >
                                        View page
                                      </Link>
                                    </>
                                  )}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-2 text-right font-numeric text-[#5C554F] whitespace-nowrap">
                            {p.priceInr > 0 ? formatInr(p.priceInr) : "—"}
                          </td>
                          <td className="py-3 px-2 text-right font-numeric text-[#5C554F]">
                            {p.views}
                          </td>
                          <td className="py-3 px-2 text-right font-numeric">
                            <span>{p.addToBagCount}</span>
                            {p.views > 0 && (
                              <span className="block text-[10px] text-[#827A73]">
                                {p.viewToBagRate}%
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-2 text-right font-numeric text-[#5C554F]">
                            {p.wishlistAdds}
                          </td>
                          <td className="py-3 px-2 text-right font-numeric">
                            <span className="font-medium text-[#141211]">
                              {p.unitsSold}
                            </span>
                            {(p.pendingUnits > 0 || p.refundedUnits > 0) && (
                              <span className="block text-[10px] text-[#827A73]">
                                {p.pendingUnits > 0 ? `${p.pendingUnits} pend` : ""}
                                {p.pendingUnits > 0 && p.refundedUnits > 0 ? " · " : ""}
                                {p.refundedUnits > 0 ? `${p.refundedUnits} ref` : ""}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-2 text-right font-numeric min-w-[115px]">
                            <span className="font-semibold text-[#42050A]">
                              {formatInr(p.revenueInr)}
                            </span>
                            {revPct > 0 && (
                              <div className="h-1 w-full rounded-full bg-[#EFE6D8] mt-1 overflow-hidden">
                                <div
                                  style={{ width: `${revPct}%` }}
                                  className="h-full rounded-full bg-[#42050A]"
                                />
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-2 text-right font-numeric text-[#141211]">
                            {p.conversionRate}%
                          </td>
                          <td className="py-3 px-2 text-right font-numeric whitespace-nowrap">
                            {p.reviewCount > 0 ? (
                              <span className="inline-flex items-center gap-1 text-xs text-[#141211]">
                                <Star size={12} weight="fill" className="text-[#C58B2B]" />
                                <span>{p.averageRating.toFixed(1)}</span>
                                <span className="text-[#827A73]">({p.reviewCount})</span>
                              </span>
                            ) : (
                              <span className="text-xs text-[#827A73]">—</span>
                            )}
                          </td>
                          <td className="py-3 px-2 text-right font-numeric">
                            {p.isCatalogProduct ? (
                              <span
                                className={
                                  p.lowStockSizes.length > 0 && p.isActive
                                    ? "font-semibold text-[#8B1A22]"
                                    : "text-[#141211]"
                                }
                              >
                                {p.totalStock}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="py-3 pl-2 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSlug(isExpanded ? null : p.slug)
                              }
                              className="px-2.5 py-1 rounded-md border border-[#E6DDD1] bg-[#FAF7F2] hover:border-[#42050A] text-xs font-medium text-[#42050A] cursor-pointer"
                            >
                              {isExpanded ? "Hide" : "Details"}
                            </button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-[#FAF7F2]/60 border-b border-[#E8E2D9]">
                            <td colSpan={11} className="p-4">
                              <SizeMatrixDetail product={p} />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function SizeMatrixDetail({ product }: { product: ProductPerformanceRow }) {
  const variantBySize = new Map(product.variantStock.map((v) => [v.size, v]));

  return (
    <div className="flex flex-col gap-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-[#141211]">
          Size Demand & Live Inventory — {product.name}
        </p>
        <p className="text-[#5C554F]">
          Buy Now clicks: <strong>{product.buyNowClicks}</strong> · Paid Orders:{" "}
          <strong>{product.ordersCount}</strong>
          {product.lastSoldAt && (
            <>
              {" · Last sold: "}
              <strong>{toIstDateIso(product.lastSoldAt)}</strong>
            </>
          )}
        </p>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {ALL_SIZES.map((size) => {
          const sold = product.sizeUnitsSold[size] ?? 0;
          const variant = variantBySize.get(size);
          const low = variant && variant.isActive && variant.stockQty <= 5;
          return (
            <div
              key={size}
              className={`p-2.5 rounded-lg border ${
                low
                  ? "bg-[#FBECEC]/60 border-[#E8BFC2]"
                  : "bg-[#FFFFFF] border-[#E6DDD1]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#141211]">{size}</span>
                <span className="font-numeric text-[#42050A] font-semibold">
                  {sold} sold
                </span>
              </div>
              {variant ? (
                <p
                  className={`mt-1 text-[11px] font-numeric ${
                    low ? "text-[#8B1A22] font-semibold" : "text-[#5C554F]"
                  }`}
                >
                  {variant.isActive ? `${variant.stockQty} left` : "Disabled"}
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-[#827A73]">Not stocked</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
