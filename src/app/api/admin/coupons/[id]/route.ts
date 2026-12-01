import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import { mapCouponRow } from "@/lib/coupons";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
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

  const updates: Record<string, unknown> = {};
  if (typeof body.code === "string" && body.code.trim()) {
    updates.code = body.code.trim().toUpperCase().replace(/\s+/g, "");
  }
  if (typeof body.description === "string") updates.description = body.description;
  if (body.discountType) updates.discount_type = body.discountType;
  if (body.discountValue !== undefined) {
    updates.discount_value = Math.max(1, Math.round(Number(body.discountValue)));
  }
  if (body.minOrderInr !== undefined) {
    updates.min_order_inr = Math.max(0, Math.round(Number(body.minOrderInr)));
  }
  if (body.maxDiscountInr !== undefined) {
    updates.max_discount_inr =
      body.maxDiscountInr && Number(body.maxDiscountInr) > 0
        ? Math.round(Number(body.maxDiscountInr))
        : null;
  }
  if (body.usageLimit !== undefined) {
    updates.usage_limit =
      body.usageLimit && Number(body.usageLimit) > 0
        ? Math.round(Number(body.usageLimit))
        : null;
  }
  if (body.startsAt !== undefined) updates.starts_at = body.startsAt || null;
  if (body.expiresAt !== undefined) updates.expires_at = body.expiresAt || null;
  if (body.isActive !== undefined) updates.is_active = Boolean(body.isActive);

  const { data, error } = await auth.adminDb
    .from("coupons")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Failed to update coupon" },
      { status: 400 }
    );
  }

  return NextResponse.json({
    coupon: mapCouponRow(data as Record<string, unknown>),
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { error } = await auth.adminDb.from("coupons").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
