export type ProductSize = "XS" | "S" | "M" | "L" | "XL" | "XXL";

export const ALL_SIZES: ProductSize[] = ["XS", "S", "M", "L", "XL", "XXL"];

export type ProductSilhouetteTag =
  | "Bell sleeves"
  | "Halter neck"
  | "Noodle strap"
  | "Corset back"
  | (string & {});

export interface ProductMediaItem {
  id?: string;
  type: "image" | "video";
  src: string;
  poster?: string;
  alt: string;
  label: string;
  sortOrder?: number;
}

export interface ProductVariant {
  id?: string;
  size: ProductSize;
  sku: string;
  stockQty: number;
  priceOverrideInr?: number | null;
  isActive: boolean;
}

export interface ProductRatingSummary {
  averageRating: number;
  reviewCount: number;
  verifiedCount?: number;
  distribution?: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface ProductReviewRecord {
  id: string;
  productId: string;
  productSlug: string;
  productName?: string;
  userId: string;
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
}

export interface NoharaProduct {
  id?: string;
  slug: string;
  name: string;
  category: string;
  priceInr: number;
  compareAtPriceInr?: number | null;
  priceLabel: string;
  shortDescription: string;
  editorialNote: string;
  neckline: string;
  sleeveStyle: string;
  backDetail: string;
  fabricNote: string;
  printPalette: string;
  fitGuidance: string;
  tags: ProductSilhouetteTag[];
  sizes: ProductSize[];
  variants?: ProductVariant[];
  featuredOn?: string;
  primaryImage: string;
  hoverImage: string;
  gallery: ProductMediaItem[];
  washCare: string[];
  showOnHome?: boolean;
  isActive?: boolean;
  sortOrder?: number;
  ratingSummary?: ProductRatingSummary;
}

export interface ReelShowcaseItem {
  id: string;
  title: string;
  subtitle: string;
  videoSrc: string;
  posterSrc: string;
  productSlug: string;
  credit: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface CommunitySpotlightItem {
  id?: string;
  handle: string;
  metric: string;
  image: string;
  alt: string;
  productSlug: string;
  note: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface FaqItem {
  id?: string;
  question: string;
  answer: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface SizeGuideRow {
  size: ProductSize;
  chest: string;
  waist: string;
  length: string;
  sortOrder?: number;
}

export interface StoreSettings {
  brandName: string;
  tagline: string;
  contactEmail: string;
  instagramUrl: string;
  shippingFeeInr: number;
  freeShippingThresholdInr: number;
  shippingTimeline: string;
  returnWindow: string;
  gstPercent: number;
  announcementItems: string[];
  heroDesktopUrl: string;
  heroMobileUrl: string;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  email: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface UserProfile {
  id: string;
  email: string | null;
  fullName: string;
  phone: string;
  role: "customer" | "admin";
  defaultAddress: ShippingAddress | null;
}

export interface CouponRecord {
  id: string;
  code: string;
  description: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  minOrderInr: number;
  maxDiscountInr: number | null;
  usageLimit: number | null;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt?: string;
}

export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "refunded"
  | "partially_refunded";

export type FulfillmentStatus =
  | "pending"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export interface OrderItemRecord {
  id?: string;
  orderId?: string;
  productId?: string | null;
  productSlug: string;
  productName: string;
  size: ProductSize;
  quantity: number;
  unitPriceInr: number;
  lineTotalInr: number;
  imageUrl?: string | null;
}

export interface PaymentTransactionRecord {
  id: string;
  orderId: string;
  gateway: string;
  cashfreeOrderId: string | null;
  cfPaymentId: string | null;
  amountInr: number;
  currency: string;
  status: string;
  paymentMethod: string | null;
  gatewayMessage: string | null;
  createdAt: string;
}

export interface OrderEventRecord {
  id: string;
  orderId: string;
  eventType: string;
  summary: string;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
  subtotalInr: number;
  discountInr: number;
  shippingInr: number;
  totalInr: number;
  couponCode: string | null;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  shippingCourier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  adminNotes: string | null;
  customerNotes: string | null;
  cashfreeOrderId: string | null;
  cashfreePaymentId: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  items?: OrderItemRecord[];
  transactions?: PaymentTransactionRecord[];
  events?: OrderEventRecord[];
}

export interface StorefrontPayload {
  products: NoharaProduct[];
  reels: ReelShowcaseItem[];
  spotlights: CommunitySpotlightItem[];
  faqs: FaqItem[];
  sizeGuideRows: SizeGuideRow[];
  settings: StoreSettings;
  dataSource: "supabase" | "defaults";
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}
