import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createPublicSupabaseClient } from "./supabase/admin";
import { computeRatingSummary } from "./reviews";
import {
  ALL_SIZES,
  DEFAULT_FAQS,
  DEFAULT_PRODUCTS,
  DEFAULT_REELS,
  DEFAULT_SIZE_GUIDE_ROWS,
  DEFAULT_SPOTLIGHTS,
  DEFAULT_STORE_SETTINGS,
  getDefaultProductBySlug,
} from "./catalog-defaults";
import {
  formatInr,
  type CommunitySpotlightItem,
  type FaqItem,
  type NoharaProduct,
  type OrderRecord,
  type ProductMediaItem,
  type ProductSilhouetteTag,
  type ProductSize,
  type ProductVariant,
  type ReelShowcaseItem,
  type SizeGuideRow,
  type StoreSettings,
  type StorefrontPayload,
} from "./types";

function mapDbProduct(row: Record<string, unknown>): NoharaProduct {
  const rawVariants = Array.isArray(row.product_variants)
    ? (row.product_variants as Record<string, unknown>[])
    : [];
  const rawMedia = Array.isArray(row.product_media)
    ? (row.product_media as Record<string, unknown>[])
    : [];

  const sizeOrder = new Map(ALL_SIZES.map((s, idx) => [s, idx]));
  const variants: ProductVariant[] = rawVariants
    .map((v) => ({
      id: String(v.id),
      size: String(v.size) as ProductSize,
      sku: String(v.sku),
      stockQty: Number(v.stock_qty ?? 0),
      priceOverrideInr:
        v.price_override_inr !== null && v.price_override_inr !== undefined
          ? Number(v.price_override_inr)
          : null,
      isActive: Boolean(v.is_active ?? true),
    }))
    .sort((a, b) => (sizeOrder.get(a.size) ?? 99) - (sizeOrder.get(b.size) ?? 99));

  const gallery: ProductMediaItem[] = rawMedia
    .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0))
    .map((m) => ({
      id: String(m.id),
      type: m.media_type === "video" ? "video" : "image",
      src: String(m.src),
      poster: m.poster ? String(m.poster) : undefined,
      alt: String(m.alt ?? ""),
      label: String(m.label ?? "View"),
      sortOrder: Number(m.sort_order ?? 0),
    }));

  const priceInr = Number(row.price_inr ?? 1499);
  const activeSizes = variants.filter((v) => v.isActive).map((v) => v.size);

  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    category: String(row.category ?? "Signature Drop"),
    priceInr,
    compareAtPriceInr:
      row.compare_at_price_inr !== null && row.compare_at_price_inr !== undefined
        ? Number(row.compare_at_price_inr)
        : null,
    priceLabel: formatInr(priceInr),
    shortDescription: String(row.short_description ?? ""),
    editorialNote: String(row.editorial_note ?? ""),
    neckline: String(row.neckline ?? ""),
    sleeveStyle: String(row.sleeve_style ?? ""),
    backDetail: String(row.back_detail ?? ""),
    fabricNote: String(row.fabric_note ?? ""),
    printPalette: String(row.print_palette ?? ""),
    fitGuidance: String(row.fit_guidance ?? ""),
    tags: Array.isArray(row.tags)
      ? (row.tags as ProductSilhouetteTag[])
      : [],
    sizes: activeSizes.length > 0 ? activeSizes : ALL_SIZES,
    variants,
    featuredOn: row.featured_on ? String(row.featured_on) : undefined,
    primaryImage: String(row.primary_image),
    hoverImage: String(row.hover_image || row.primary_image),
    gallery: gallery.length
      ? gallery
      : [
          {
            type: "image",
            src: String(row.primary_image),
            alt: String(row.name),
            label: "Front view",
          },
        ],
    washCare: Array.isArray(row.wash_care)
      ? (row.wash_care as string[])
      : [],
    showOnHome: Boolean(row.show_on_home ?? true),
    isActive: Boolean(row.is_active ?? true),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapSettingsRow(row: Record<string, unknown> | null): StoreSettings {
  if (!row) return DEFAULT_STORE_SETTINGS;
  return {
    brandName: String(row.brand_name || DEFAULT_STORE_SETTINGS.brandName),
    tagline: String(row.tagline || DEFAULT_STORE_SETTINGS.tagline),
    contactEmail: String(row.contact_email || DEFAULT_STORE_SETTINGS.contactEmail),
    instagramUrl: String(row.instagram_url || DEFAULT_STORE_SETTINGS.instagramUrl),
    shippingFeeInr: Number(
      row.shipping_fee_inr ?? DEFAULT_STORE_SETTINGS.shippingFeeInr
    ),
    freeShippingThresholdInr: Number(
      row.free_shipping_threshold_inr ??
        DEFAULT_STORE_SETTINGS.freeShippingThresholdInr
    ),
    shippingTimeline: String(
      row.shipping_timeline || DEFAULT_STORE_SETTINGS.shippingTimeline
    ),
    returnWindow: String(row.return_window || DEFAULT_STORE_SETTINGS.returnWindow),
    gstPercent: Number(row.gst_percent ?? DEFAULT_STORE_SETTINGS.gstPercent),
    announcementItems: Array.isArray(row.announcement_items)
      ? (row.announcement_items as string[])
      : DEFAULT_STORE_SETTINGS.announcementItems,
    heroDesktopUrl: String(
      row.hero_desktop_url || DEFAULT_STORE_SETTINGS.heroDesktopUrl
    ),
    heroMobileUrl: String(
      row.hero_mobile_url || DEFAULT_STORE_SETTINGS.heroMobileUrl
    ),
  };
}

export async function getStorefrontDataUncached(): Promise<StorefrontPayload> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return {
      products: DEFAULT_PRODUCTS,
      reels: DEFAULT_REELS,
      spotlights: DEFAULT_SPOTLIGHTS,
      faqs: DEFAULT_FAQS,
      sizeGuideRows: DEFAULT_SIZE_GUIDE_ROWS,
      settings: DEFAULT_STORE_SETTINGS,
      dataSource: "defaults",
    };
  }

  try {
    const [prodRes, reelsRes, spotRes, faqRes, sizeRes, settingsRes, reviewsRes] =
      await Promise.all([
        supabase
          .from("products")
          .select("*, product_variants(*), product_media(*)")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("reels")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("community_spotlights")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("faqs")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("size_guide_rows")
          .select("*")
          .order("sort_order", { ascending: true }),
        supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
        supabase
          .from("product_reviews")
          .select("product_slug, rating, is_verified_purchase")
          .eq("is_approved", true),
      ]);

    const reviewsBySlug = new Map<
      string,
      Array<{ rating: number; isVerifiedPurchase: boolean }>
    >();
    if (!reviewsRes.error && reviewsRes.data) {
      for (const r of reviewsRes.data) {
        const slug = String(r.product_slug || "");
        if (!slug) continue;
        const arr = reviewsBySlug.get(slug) || [];
        arr.push({
          rating: Number(r.rating ?? 5),
          isVerifiedPurchase: Boolean(r.is_verified_purchase ?? false),
        });
        reviewsBySlug.set(slug, arr);
      }
    }

    const baseProducts = prodRes.data?.length
      ? prodRes.data.map((r) => mapDbProduct(r as Record<string, unknown>))
      : DEFAULT_PRODUCTS;

    const products = baseProducts.map((p) => {
      const rows = reviewsBySlug.get(p.slug);
      if (!rows || rows.length === 0) return p;
      return {
        ...p,
        ratingSummary: computeRatingSummary(rows),
      };
    });

    const reels: ReelShowcaseItem[] = reelsRes.data?.length
      ? reelsRes.data.map((r) => ({
          id: String(r.id),
          title: String(r.title),
          subtitle: String(r.subtitle),
          videoSrc: String(r.video_src),
          posterSrc: String(r.poster_src),
          productSlug: String(r.product_slug),
          credit: String(r.credit),
          sortOrder: Number(r.sort_order ?? 0),
          isActive: Boolean(r.is_active ?? true),
        }))
      : DEFAULT_REELS;

    const spotlights: CommunitySpotlightItem[] = spotRes.data?.length
      ? spotRes.data.map((s) => ({
          id: String(s.id),
          handle: String(s.handle),
          metric: String(s.metric),
          image: String(s.image),
          alt: String(s.alt),
          productSlug: String(s.product_slug),
          note: String(s.note),
          sortOrder: Number(s.sort_order ?? 0),
          isActive: Boolean(s.is_active ?? true),
        }))
      : DEFAULT_SPOTLIGHTS;

    const faqs: FaqItem[] = faqRes.data?.length
      ? faqRes.data.map((f) => ({
          id: String(f.id),
          question: String(f.question),
          answer: String(f.answer),
          sortOrder: Number(f.sort_order ?? 0),
          isActive: Boolean(f.is_active ?? true),
        }))
      : DEFAULT_FAQS;

    const sizeGuideRows: SizeGuideRow[] = sizeRes.data?.length
      ? sizeRes.data.map((r) => ({
          size: String(r.size) as ProductSize,
          chest: String(r.chest),
          waist: String(r.waist),
          length: String(r.length),
          sortOrder: Number(r.sort_order ?? 0),
        }))
      : DEFAULT_SIZE_GUIDE_ROWS;

    const settings = mapSettingsRow(
      (settingsRes.data as Record<string, unknown> | null) || null
    );

    const hasLiveRows = Boolean(prodRes.data?.length);

    return {
      products,
      reels,
      spotlights,
      faqs,
      sizeGuideRows,
      settings,
      dataSource: hasLiveRows ? "supabase" : "defaults",
    };
  } catch {
    return {
      products: DEFAULT_PRODUCTS,
      reels: DEFAULT_REELS,
      spotlights: DEFAULT_SPOTLIGHTS,
      faqs: DEFAULT_FAQS,
      sizeGuideRows: DEFAULT_SIZE_GUIDE_ROWS,
      settings: DEFAULT_STORE_SETTINGS,
      dataSource: "defaults",
    };
  }
}

const getCachedStorefrontData = unstable_cache(
  getStorefrontDataUncached,
  ["nohara-storefront-v1"],
  { revalidate: 60, tags: ["storefront"] }
);

export const getStorefrontData = cache(async (): Promise<StorefrontPayload> => {
  return getCachedStorefrontData();
});

export async function getStoreProductBySlug(
  slug: string
): Promise<NoharaProduct | null> {
  const normalized = slug === "crimson-diamond-corset" ? "chandhini" : slug;
  const { products } = await getStorefrontData();
  const match = products.find((p) => p.slug === normalized);
  if (match) return match;

  return getDefaultProductBySlug(normalized) || null;
}

export async function getRelatedStoreProducts(
  currentSlug: string,
  limit = 4
): Promise<NoharaProduct[]> {
  const { products } = await getStorefrontData();
  return products.filter((p) => p.slug !== currentSlug).slice(0, limit);
}

export async function getStoreSettings(): Promise<StoreSettings> {
  const { settings } = await getStorefrontData();
  return settings;
}

const EMPTY_PRODUCT_FIELDS = {
  category: "",
  shortDescription: "",
  editorialNote: "",
  neckline: "",
  sleeveStyle: "",
  backDetail: "",
  fabricNote: "",
  printPalette: "",
  fitGuidance: "",
  tags: [] as ProductSilhouetteTag[],
  gallery: [] as ProductMediaItem[],
  washCare: [] as string[],
};

function toBaseSlimProduct(p: NoharaProduct): NoharaProduct {
  return {
    ...EMPTY_PRODUCT_FIELDS,
    id: p.id,
    slug: p.slug,
    name: p.name,
    priceInr: p.priceInr,
    compareAtPriceInr: p.compareAtPriceInr ?? null,
    priceLabel: p.priceLabel,
    sizes: p.sizes,
    variants: p.variants,
    primaryImage: p.primaryImage,
    hoverImage: p.primaryImage,
    showOnHome: p.showOnHome,
    isActive: p.isActive,
    sortOrder: p.sortOrder,
    ratingSummary: p.ratingSummary,
  };
}

/** Slim product representation for RootLayout StoreContext (Bag, Footer, Checkout, Wishlist). */
export function toStoreContextProducts(
  products: NoharaProduct[]
): NoharaProduct[] {
  return products.map(toBaseSlimProduct);
}

/** Slim product representation for ProductCard grids (strips full galleries & long copy). */
export function toShowcaseCardProducts(
  products: NoharaProduct[],
  includeSearchFields = false
): NoharaProduct[] {
  return products.map((p) => ({
    ...toBaseSlimProduct(p),
    category: includeSearchFields ? p.category : "",
    shortDescription: includeSearchFields ? p.shortDescription : "",
    neckline: p.neckline,
    sleeveStyle: p.sleeveStyle,
    backDetail: includeSearchFields ? p.backDetail : "",
    fabricNote: includeSearchFields ? p.fabricNote : "",
    printPalette: includeSearchFields ? p.printPalette : "",
    tags: p.tags,
    featuredOn: includeSearchFields ? p.featuredOn : undefined,
    hoverImage: p.hoverImage,
    gallery: p.gallery[0]
      ? [
          {
            type: p.gallery[0].type,
            src: p.gallery[0].src,
            alt: p.gallery[0].alt,
            label: p.gallery[0].label,
          },
        ]
      : [],
  }));
}

export function mapOrderRow(row: Record<string, unknown>): OrderRecord {
  const rawItems = Array.isArray(row.order_items)
    ? (row.order_items as Record<string, unknown>[])
    : [];
  const rawTx = Array.isArray(row.payment_transactions)
    ? (row.payment_transactions as Record<string, unknown>[])
    : [];
  const rawEvents = Array.isArray(row.order_events)
    ? (row.order_events as Record<string, unknown>[])
    : [];

  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    userId: row.user_id ? String(row.user_id) : null,
    customerName: String(row.customer_name),
    customerEmail: String(row.customer_email),
    customerPhone: String(row.customer_phone),
    shippingAddress: (row.shipping_address as OrderRecord["shippingAddress"]) || {
      fullName: "",
      phone: "",
      email: "",
      line1: "",
      city: "",
      state: "",
      pincode: "",
    },
    subtotalInr: Number(row.subtotal_inr ?? 0),
    discountInr: Number(row.discount_inr ?? 0),
    shippingInr: Number(row.shipping_inr ?? 0),
    totalInr: Number(row.total_inr ?? 0),
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    paymentStatus: String(row.payment_status ?? "pending") as OrderRecord["paymentStatus"],
    fulfillmentStatus: String(
      row.fulfillment_status ?? "pending"
    ) as OrderRecord["fulfillmentStatus"],
    shippingCourier: row.shipping_courier ? String(row.shipping_courier) : null,
    trackingNumber: row.tracking_number ? String(row.tracking_number) : null,
    trackingUrl: row.tracking_url ? String(row.tracking_url) : null,
    adminNotes: row.admin_notes ? String(row.admin_notes) : null,
    customerNotes: row.customer_notes ? String(row.customer_notes) : null,
    cashfreeOrderId: row.cashfree_order_id ? String(row.cashfree_order_id) : null,
    cashfreePaymentId: row.cashfree_payment_id
      ? String(row.cashfree_payment_id)
      : null,
    paidAt: row.paid_at ? String(row.paid_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at || row.created_at),
    items: rawItems.map((it) => ({
      id: String(it.id),
      orderId: String(it.order_id),
      productId: it.product_id ? String(it.product_id) : null,
      productSlug: String(it.product_slug),
      productName: String(it.product_name),
      size: String(it.size) as ProductSize,
      quantity: Number(it.quantity ?? 1),
      unitPriceInr: Number(it.unit_price_inr ?? 0),
      lineTotalInr: Number(it.line_total_inr ?? 0),
      imageUrl: it.image_url ? String(it.image_url) : null,
    })),
    transactions: rawTx
      .sort(
        (a, b) =>
          new Date(String(b.created_at)).getTime() -
          new Date(String(a.created_at)).getTime()
      )
      .map((tx) => ({
        id: String(tx.id),
        orderId: String(tx.order_id),
        gateway: String(tx.gateway ?? "cashfree"),
        cashfreeOrderId: tx.cashfree_order_id ? String(tx.cashfree_order_id) : null,
        cfPaymentId: tx.cf_payment_id ? String(tx.cf_payment_id) : null,
        amountInr: Number(tx.amount_inr ?? 0),
        currency: String(tx.currency ?? "INR"),
        status: String(tx.status ?? "PENDING"),
        paymentMethod: tx.payment_method ? String(tx.payment_method) : null,
        gatewayMessage: tx.gateway_message ? String(tx.gateway_message) : null,
        createdAt: String(tx.created_at),
      })),
    events: rawEvents
      .sort(
        (a, b) =>
          new Date(String(b.created_at)).getTime() -
          new Date(String(a.created_at)).getTime()
      )
      .map((ev) => ({
        id: String(ev.id),
        orderId: String(ev.order_id),
        eventType: String(ev.event_type),
        summary: String(ev.summary),
        createdAt: String(ev.created_at),
      })),
  };
}
