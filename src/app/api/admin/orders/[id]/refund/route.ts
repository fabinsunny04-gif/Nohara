import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import { createCashfreeRefund, isCashfreeConfigured } from "@/lib/cashfree";
import { mapOrderRow } from "@/lib/store-data";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isCashfreeConfigured()) {
    return NextResponse.json(
      { error: "Cashfree credentials are not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const body = (await request.json()) as {
    amountInr?: number;
    reason?: string;
  };

  const { data: orderRow, error } = await auth.adminDb
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !orderRow || !orderRow.cashfree_order_id) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (orderRow.payment_status !== "paid" && orderRow.payment_status !== "partially_refunded") {
    return NextResponse.json(
      { error: "Only paid orders can be refunded via Cashfree." },
      { status: 400 }
    );
  }

  const refundAmount = Number(body.amountInr ?? orderRow.total_inr);
  if (!(refundAmount > 0 && refundAmount <= Number(orderRow.total_inr))) {
    return NextResponse.json(
      { error: "Invalid refund amount." },
      { status: 400 }
    );
  }

  const refundId = `ref_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`;
  const reason = (body.reason || "Customer refund processed by admin").slice(0, 180);

  try {
    const cfResp = await createCashfreeRefund({
      orderId: String(orderRow.cashfree_order_id),
      refundId,
      refundAmount,
      refundNote: reason,
    });

    const isFull = refundAmount >= Number(orderRow.total_inr);

    await auth.adminDb
      .from("orders")
      .update({
        payment_status: isFull ? "refunded" : "partially_refunded",
        fulfillment_status: isFull ? "refunded" : orderRow.fulfillment_status,
      })
      .eq("id", id);

    await auth.adminDb.from("payment_transactions").insert({
      order_id: id,
      user_id: orderRow.user_id,
      gateway: "cashfree",
      cashfree_order_id: orderRow.cashfree_order_id,
      cf_payment_id: cfResp.cf_refund_id ? String(cfResp.cf_refund_id) : refundId,
      amount_inr: refundAmount,
      status: "REFUNDED",
      payment_method: "refund",
      gateway_message: reason,
      raw_payload: cfResp,
    });

    await auth.adminDb.from("order_events").insert({
      order_id: id,
      actor_user_id: auth.userId,
      event_type: "refund_initiated",
      summary: `Refund ₹${refundAmount} initiated via Cashfree (${reason})`,
    });

    const { data: refreshed } = await auth.adminDb
      .from("orders")
      .select("*, order_items(*), payment_transactions(*), order_events(*)")
      .eq("id", id)
      .single();

    return NextResponse.json({
      order: mapOrderRow(refreshed as Record<string, unknown>),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cashfree refund failed" },
      { status: 500 }
    );
  }
}
