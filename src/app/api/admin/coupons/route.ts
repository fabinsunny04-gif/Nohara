import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import { mapCouponRow } from "@/lib/coupons";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.adminDb
    .from("coupons")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    coupons: (data || []).map((r) => mapCouponRow(r as Record<string, unknown>)),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      code?: string;
      description?: string;
      discountType?: "percent" | "fixed";
      discountValue?: number;
      minOrderInr?: number;
      maxDiscountInr?: number | null;
      usageLimit?: number | null;
      startsAt?: string | null;
      expiresAt?: string | null;
      isActive?: boolean;
    };

    const code = String(body.code || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");
    const discountValue = Math.round(Number(body.discountValue ?? 0));

    if (!code || discountValue <= 0) {
      return NextResponse.json(
        { error: "Coupon code and positive discount value are required." },
        { status: 400 }
      );
    }

    const { data, error } = await auth.adminDb
      .from("coupons")
      .insert({
        code,
        description: String(body.description || ""),
        discount_type: body.discountType === "fixed" ? "fixed" : "percent",
        discount_value: discountValue,
        min_order_inr: Math.max(0, Math.round(Number(body.minOrderInr ?? 0))),
        max_discount_inr:
          body.maxDiscountInr && Number(body.maxDiscountInr) > 0
            ? Math.round(Number(body.maxDiscountInr))
            : null,
        usage_limit:
          body.usageLimit && Number(body.usageLimit) > 0
            ? Math.round(Number(body.usageLimit))
            : null,
        starts_at: body.startsAt || null,
        expires_at: body.expiresAt || null,
        is_active: body.isActive ?? true,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to create coupon." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { coupon: mapCouponRow(data as Record<string, unknown>) },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create coupon" },
      { status: 500 }
    );
  }
}
