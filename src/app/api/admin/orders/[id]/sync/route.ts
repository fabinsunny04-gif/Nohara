import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import {
  fetchCashfreeOrder,
  fetchCashfreePayments,
  isCashfreeConfigured,
} from "@/lib/cashfree";
import { mapOrderRow } from "@/lib/store-data";

export async function POST(
  _request: Request,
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
  const { data: orderRow, error } = await auth.adminDb
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !orderRow || !orderRow.cashfree_order_id) {
    return NextResponse.json(
      { error: "Cashfree order reference not found for this order." },
      { status: 404 }
    );
  }

  try {
    const cfOrder = await fetchCashfreeOrder(String(orderRow.cashfree_order_id));
    const attempts = await fetchCashfreePayments(
      String(orderRow.cashfree_order_id)
    );
    const paidAttempt = attempts.find((a) => a.payment_status === "SUCCESS");

    if (cfOrder.order_status === "PAID" && orderRow.payment_status !== "paid") {
      await auth.adminDb.rpc("confirm_order_payment", {
        p_order_id: orderRow.id,
        p_cf_payment_id: paidAttempt?.cf_payment_id
          ? String(paidAttempt.cf_payment_id)
          : String(cfOrder.cf_order_id || orderRow.cashfree_order_id),
        p_payment_method: paidAttempt?.payment_group || "cashfree",
        p_amount: paidAttempt?.payment_amount ?? orderRow.total_inr,
        p_raw: { cfOrder, paidAttempt },
      });
    }

    const { data: refreshed } = await auth.adminDb
      .from("orders")
      .select("*, order_items(*), payment_transactions(*), order_events(*)")
      .eq("id", id)
      .single();

    return NextResponse.json({
      cfStatus: cfOrder.order_status,
      order: mapOrderRow(refreshed as Record<string, unknown>),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cashfree sync failed" },
      { status: 500 }
    );
  }
}
