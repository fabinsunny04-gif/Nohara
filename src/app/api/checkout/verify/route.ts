import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { mapOrderRow } from "@/lib/store-data";
import {
  fetchCashfreeOrder,
  fetchCashfreePayments,
  isCashfreeConfigured,
} from "@/lib/cashfree";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const cfOrNumber = searchParams.get("order_id")?.trim() || "";
    if (!cfOrNumber) {
      return NextResponse.json(
        { error: "order_id parameter is required." },
        { status: 400 }
      );
    }

    const adminDb = createAdminClient();
    if (!adminDb) {
      return NextResponse.json(
        { error: "Supabase backend is not configured." },
        { status: 503 }
      );
    }

    const { data: initialRow, error } = await adminDb
      .from("orders")
      .select("*, order_items(*), payment_transactions(*), order_events(*)")
      .or(
        `cashfree_order_id.eq.${cfOrNumber},order_number.eq.${cfOrNumber.toUpperCase()}`
      )
      .maybeSingle();

    if (error || !initialRow) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (
      initialRow.payment_status === "pending" &&
      initialRow.cashfree_order_id &&
      isCashfreeConfigured()
    ) {
      try {
        const cfOrder = await fetchCashfreeOrder(String(initialRow.cashfree_order_id));
        const attempts = await fetchCashfreePayments(
          String(initialRow.cashfree_order_id)
        );
        const successAttempt = attempts.find(
          (a) => a.payment_status === "SUCCESS"
        );

        if (cfOrder.order_status === "PAID") {
          const cfPaymentId = successAttempt?.cf_payment_id
            ? String(successAttempt.cf_payment_id)
            : `cf_${cfOrder.cf_order_id || initialRow.cashfree_order_id}`;
          const method = successAttempt?.payment_group || "cashfree";
          const amount =
            successAttempt?.payment_amount ?? cfOrder.order_amount ?? initialRow.total_inr;

          await adminDb.rpc("confirm_order_payment", {
            p_order_id: initialRow.id,
            p_cf_payment_id: cfPaymentId,
            p_payment_method: method,
            p_amount: amount,
            p_raw: { order: cfOrder, payment: successAttempt ?? null },
          });
          revalidateTag("storefront", { expire: 0 });
        } else if (attempts.some((a) => a.payment_status === "FAILED")) {
          const failed = attempts.find((a) => a.payment_status === "FAILED");
          const cfFailId = failed?.cf_payment_id ? String(failed.cf_payment_id) : null;

          // Avoid duplicating identical failed transaction logs
          const { count } = cfFailId
            ? await adminDb
                .from("payment_transactions")
                .select("*", { count: "exact", head: true })
                .eq("cf_payment_id", cfFailId)
                .eq("status", "FAILED")
            : { count: 0 };

          if (!count) {
            await adminDb.from("payment_transactions").insert({
              order_id: initialRow.id,
              user_id: initialRow.user_id,
              gateway: "cashfree",
              cashfree_order_id: initialRow.cashfree_order_id,
              cf_payment_id: cfFailId,
              amount_inr: failed?.payment_amount ?? initialRow.total_inr,
              status: "FAILED",
              payment_method: failed?.payment_group || null,
              gateway_message: failed?.payment_message || "Payment failed",
              raw_payload: failed || {},
            });
          }

          await adminDb
            .from("orders")
            .update({ payment_status: "failed" })
            .eq("id", initialRow.id)
            .eq("payment_status", "pending");
        }
      } catch {
        // Return current DB row if Cashfree API poll fails transiently
      }
    }

    const { data: refreshed } = await adminDb
      .from("orders")
      .select("*, order_items(*), payment_transactions(*), order_events(*)")
      .eq("id", initialRow.id)
      .single();

    return NextResponse.json({
      order: mapOrderRow((refreshed || initialRow) as Record<string, unknown>),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification failed" },
      { status: 500 }
    );
  }
}
