import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import { mapOrderRow } from "@/lib/store-data";
import type { FulfillmentStatus, PaymentStatus, ShippingAddress } from "@/lib/types";

const FULFILLMENT_SET = new Set<FulfillmentStatus>([
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
]);

const PAYMENT_SET = new Set<PaymentStatus>([
  "pending",
  "paid",
  "failed",
  "refunded",
  "partially_refunded",
]);

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { data, error } = await auth.adminDb
    .from("orders")
    .select("*, order_items(*), payment_transactions(*), order_events(*)")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({
    order: mapOrderRow(data as Record<string, unknown>),
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = (await request.json()) as {
    fulfillmentStatus?: FulfillmentStatus;
    paymentStatus?: PaymentStatus;
    shippingCourier?: string | null;
    trackingNumber?: string | null;
    trackingUrl?: string | null;
    adminNotes?: string | null;
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
    shippingAddress?: ShippingAddress;
  };

  const { data: existing, error: fetchErr } = await auth.adminDb
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};
  const changes: string[] = [];

  if (
    body.fulfillmentStatus &&
    FULFILLMENT_SET.has(body.fulfillmentStatus) &&
    body.fulfillmentStatus !== existing.fulfillment_status
  ) {
    updates.fulfillment_status = body.fulfillmentStatus;
    changes.push(`fulfillment -> ${body.fulfillmentStatus}`);
  }

  if (
    body.paymentStatus &&
    PAYMENT_SET.has(body.paymentStatus) &&
    body.paymentStatus !== existing.payment_status
  ) {
    updates.payment_status = body.paymentStatus;
    if (body.paymentStatus === "paid" && !existing.paid_at) {
      updates.paid_at = new Date().toISOString();
    }
    changes.push(`payment -> ${body.paymentStatus}`);
  }

  if (body.shippingCourier !== undefined) {
    updates.shipping_courier = body.shippingCourier || null;
  }
  if (body.trackingNumber !== undefined) {
    updates.tracking_number = body.trackingNumber || null;
    if (body.trackingNumber && body.trackingNumber !== existing.tracking_number) {
      changes.push(`tracking ${body.trackingNumber}`);
    }
  }
  if (body.trackingUrl !== undefined) {
    updates.tracking_url = body.trackingUrl || null;
  }
  if (body.adminNotes !== undefined) {
    updates.admin_notes = body.adminNotes || null;
  }
  if (typeof body.customerName === "string" && body.customerName.trim()) {
    updates.customer_name = body.customerName.trim();
  }
  if (typeof body.customerEmail === "string" && body.customerEmail.trim()) {
    updates.customer_email = body.customerEmail.trim().toLowerCase();
  }
  if (typeof body.customerPhone === "string" && body.customerPhone.trim()) {
    updates.customer_phone = body.customerPhone.trim();
  }
  if (body.shippingAddress) {
    updates.shipping_address = body.shippingAddress;
    changes.push("shipping address updated");
  }

  if (Object.keys(updates).length > 0) {
    const { error: updErr } = await auth.adminDb
      .from("orders")
      .update(updates)
      .eq("id", id);
    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 400 });
    }

    await auth.adminDb.from("order_events").insert({
      order_id: id,
      actor_user_id: auth.userId,
      event_type: "admin_update",
      summary: changes.length
        ? `Admin updated: ${changes.join(", ")}`
        : "Admin edited order metadata/notes",
    });
  }

  const { data: refreshed } = await auth.adminDb
    .from("orders")
    .select("*, order_items(*), payment_transactions(*), order_events(*)")
    .eq("id", id)
    .single();

  return NextResponse.json({
    order: mapOrderRow(refreshed as Record<string, unknown>),
  });
}
