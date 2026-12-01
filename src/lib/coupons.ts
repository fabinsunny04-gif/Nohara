import type { SupabaseClient } from "@supabase/supabase-js";
import type { CouponRecord } from "./types";

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  discountInr: number;
  message: string;
  coupon?: CouponRecord;
}

export function mapCouponRow(row: Record<string, unknown>): CouponRecord {
  return {
    id: String(row.id),
    code: String(row.code),
    description: String(row.description ?? ""),
    discountType: row.discount_type === "fixed" ? "fixed" : "percent",
    discountValue: Number(row.discount_value ?? 0),
    minOrderInr: Number(row.min_order_inr ?? 0),
    maxDiscountInr:
      row.max_discount_inr !== null && row.max_discount_inr !== undefined
        ? Number(row.max_discount_inr)
        : null,
    usageLimit:
      row.usage_limit !== null && row.usage_limit !== undefined
        ? Number(row.usage_limit)
        : null,
    usedCount: Number(row.used_count ?? 0),
    startsAt: (row.starts_at as string) || null,
    expiresAt: (row.expires_at as string) || null,
    isActive: Boolean(row.is_active),
    createdAt: (row.created_at as string) || undefined,
  };
}

export function computeCouponDiscount(
  coupon: CouponRecord,
  subtotalInr: number
): number {
  if (subtotalInr <= 0) return 0;
  let discount =
    coupon.discountType === "percent"
      ? Math.round((subtotalInr * coupon.discountValue) / 100)
      : Math.round(coupon.discountValue);

  if (
    coupon.discountType === "percent" &&
    coupon.maxDiscountInr !== null &&
    coupon.maxDiscountInr > 0
  ) {
    discount = Math.min(discount, coupon.maxDiscountInr);
  }

  return Math.max(0, Math.min(discount, subtotalInr));
}

export function evaluateCouponRules(
  coupon: CouponRecord,
  subtotalInr: number,
  nowMs = Date.now()
): CouponValidationResult {
  if (!coupon.isActive) {
    return {
      valid: false,
      code: coupon.code,
      discountInr: 0,
      message: "This coupon code is currently inactive.",
    };
  }

  if (coupon.startsAt && new Date(coupon.startsAt).getTime() > nowMs) {
    return {
      valid: false,
      code: coupon.code,
      discountInr: 0,
      message: "This coupon is not active yet.",
    };
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < nowMs) {
    return {
      valid: false,
      code: coupon.code,
      discountInr: 0,
      message: "This coupon code has expired.",
    };
  }

  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return {
      valid: false,
      code: coupon.code,
      discountInr: 0,
      message: "This coupon has reached its redemption limit.",
    };
  }

  if (subtotalInr < coupon.minOrderInr) {
    return {
      valid: false,
      code: coupon.code,
      discountInr: 0,
      message: `Minimum bag subtotal of ₹${coupon.minOrderInr.toLocaleString("en-IN")} required.`,
    };
  }

  const discountInr = computeCouponDiscount(coupon, subtotalInr);
  return {
    valid: discountInr > 0,
    code: coupon.code,
    discountInr,
    message:
      coupon.description ||
      `Saved ₹${discountInr.toLocaleString("en-IN")} with ${coupon.code}`,
    coupon,
  };
}

export interface PublicCouponSummary {
  code: string;
  description: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  minOrderInr: number;
  maxDiscountInr: number | null;
}

const FALLBACK_COUPONS: Record<string, CouponRecord> = {
  NOHARA10: {
    id: "fallback-nohara10",
    code: "NOHARA10",
    description: "10% off up to ₹300",
    discountType: "percent",
    discountValue: 10,
    minOrderInr: 999,
    maxDiscountInr: 300,
    usageLimit: null,
    usedCount: 0,
    startsAt: null,
    expiresAt: null,
    isActive: true,
  },
  WELCOME200: {
    id: "fallback-welcome200",
    code: "WELCOME200",
    description: "Flat ₹200 off orders ₹1,499+",
    discountType: "fixed",
    discountValue: 200,
    minOrderInr: 1499,
    maxDiscountInr: null,
    usageLimit: null,
    usedCount: 0,
    startsAt: null,
    expiresAt: null,
    isActive: true,
  },
};

export async function listActivePublicCoupons(
  supabaseAdmin: SupabaseClient | null
): Promise<PublicCouponSummary[]> {
  const now = Date.now();
  let rows: CouponRecord[];

  if (!supabaseAdmin) {
    rows = Object.values(FALLBACK_COUPONS);
  } else {
    const { data, error } = await supabaseAdmin
      .from("coupons")
      .select("*")
      .eq("is_active", true)
      .order("min_order_inr", { ascending: true });

    if (error || !data) {
      rows = Object.values(FALLBACK_COUPONS);
    } else {
      rows = data.map((r) => mapCouponRow(r as Record<string, unknown>));
    }
  }

  return rows
    .filter((c) => {
      if (!c.isActive) return false;
      if (c.startsAt && new Date(c.startsAt).getTime() > now) return false;
      if (c.expiresAt && new Date(c.expiresAt).getTime() < now) return false;
      if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return false;
      return true;
    })
    .map((c) => ({
      code: c.code,
      description:
        c.description ||
        (c.discountType === "percent"
          ? `${c.discountValue}% off`
          : `Flat ₹${c.discountValue.toLocaleString("en-IN")} off`),
      discountType: c.discountType,
      discountValue: c.discountValue,
      minOrderInr: c.minOrderInr,
      maxDiscountInr: c.maxDiscountInr,
    }));
}

export async function validateCouponServer(
  supabaseAdmin: SupabaseClient | null,
  rawCode: string,
  subtotalInr: number
): Promise<CouponValidationResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return {
      valid: false,
      code: "",
      discountInr: 0,
      message: "Enter a coupon code.",
    };
  }

  if (!supabaseAdmin) {
    const match = FALLBACK_COUPONS[code];
    if (!match) {
      return {
        valid: false,
        code,
        discountInr: 0,
        message: "Coupon code not found.",
      };
    }
    return evaluateCouponRules(match, subtotalInr);
  }

  const { data, error } = await supabaseAdmin
    .from("coupons")
    .select("*")
    .ilike("code", code)
    .maybeSingle();

  if (error || !data) {
    return {
      valid: false,
      code,
      discountInr: 0,
      message: "Invalid or expired coupon code.",
    };
  }

  return evaluateCouponRules(mapCouponRow(data), subtotalInr);
}
