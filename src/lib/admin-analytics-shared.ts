import type {
  FulfillmentStatus,
  PaymentStatus,
  ProductSize,
} from "@/lib/types";

export type AnalyticsRangeKey = "all" | "30d" | "90d" | "month" | "year";

export interface RevenueOrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  subtotalInr: number;
  discountInr: number;
  shippingInr: number;
  totalInr: number;
  couponCode: string | null;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  paymentMethod: string;
  paidAt: string | null;
  createdAt: string;
  effectiveIstDate: string;
  itemsCount: number;
  itemsSummary: string;
}

export interface RevenueSummaryStats {
  paidRevenueInr: number;
  paidSubtotalInr: number;
  paidDiscountInr: number;
  paidShippingInr: number;
  paidOrdersCount: number;
  aovInr: number;
  refundedRevenueInr: number;
  refundedOrdersCount: number;
  pendingRevenueInr: number;
  pendingOrdersCount: number;
  failedOrdersCount: number;
  totalOrdersCount: number;
  couponOrdersCount: number;
  firstOrderDate: string | null;
  latestOrderDate: string | null;
}

export interface AdminRevenuePayload {
  orders: RevenueOrderRow[];
  summary: RevenueSummaryStats;
  fetchedAt: string;
}

export interface ProductPerformanceRow {
  slug: string;
  name: string;
  category: string;
  primaryImage: string;
  priceInr: number;
  compareAtPriceInr: number | null;
  isActive: boolean;
  isCatalogProduct: boolean;
  views: number;
  addToBagCount: number;
  wishlistAdds: number;
  buyNowClicks: number;
  unitsSold: number;
  pendingUnits: number;
  refundedUnits: number;
  revenueInr: number;
  ordersCount: number;
  avgSellingPriceInr: number;
  viewToBagRate: number;
  conversionRate: number;
  averageRating: number;
  reviewCount: number;
  sizeUnitsSold: Record<ProductSize, number>;
  totalStock: number;
  lowStockSizes: Array<{ size: ProductSize; stockQty: number }>;
  variantStock: Array<{
    size: ProductSize;
    sku: string;
    stockQty: number;
    isActive: boolean;
  }>;
  lastSoldAt: string | null;
}

export interface AdminProductsPerformancePayload {
  range: AnalyticsRangeKey;
  products: ProductPerformanceRow[];
  summary: {
    totalProductsCount: number;
    activeProductsCount: number;
    totalRevenueInr: number;
    totalUnitsSold: number;
    totalViews: number;
    totalAddToBags: number;
    totalWishlistAdds: number;
    avgConversionRate: number;
    lowStockProductsCount: number;
    zeroSalesProductsCount: number;
    totalReviewsCount: number;
    avgStoreRating: number;
  };
  fetchedAt: string;
}

const IST_PARTS_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function toIstDateIso(isoTimestamp: string): string {
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) {
    return isoTimestamp.slice(0, 10);
  }
  const parts = IST_PARTS_FORMATTER.formatToParts(dt);
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function normalizeAnalyticsRange(raw: string | null): AnalyticsRangeKey {
  if (
    raw === "30d" ||
    raw === "90d" ||
    raw === "month" ||
    raw === "year" ||
    raw === "all"
  ) {
    return raw;
  }
  return "all";
}

export function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}
