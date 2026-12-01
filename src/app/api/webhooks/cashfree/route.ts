import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyCashfreeWebhookSignature } from "@/lib/cashfree";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-webhook-signature");
    const timestamp = request.headers.get("x-webhook-timestamp");

    const valid = await verifyCashfreeWebhookSignature(
      rawBody,
      signature,
      timestamp
    );
    if (!valid) {
      return NextResponse.json(
        { ok: false, error: "Invalid webhook signature" },
        { status: 400 }
      );
    }

    const adminDb = createAdminClient();
    if (!adminDb) {
      return NextResponse.json({ ok: false }, { status: 503 });
    }

    const event = JSON.parse(rawBody) as {
      type?: string;
      data?: {
        order?: { order_id?: string; order_amount?: number };
        payment?: {
          cf_payment_id?: string | number;
          payment_status?: string;
          payment_amount?: number;
          payment_group?: string;
          payment_message?: string;
        };
        refund?: {
          cf_refund_id?: string | number;
          refund_id?: string;
          refund_amount?: number;
          refund_status?: string;
        };
      };
    };

    const eventType = event.type || "";
    const cashfreeOrderId = event.data?.order?.order_id;
    if (!cashfreeOrderId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const { data: orderRow } = await adminDb
      .from("orders")
      .select("id, user_id, total_inr, payment_status, cashfree_order_id")
      .eq("cashfree_order_id", cashfreeOrderId)
      .maybeSingle();

    if (!orderRow) {
      return NextResponse.json({ ok: true, orderNotFound: true });
    }

    if (eventType === "PAYMENT_SUCCESS_WEBHOOK") {
      const payment = event.data?.payment;
      await adminDb.rpc("confirm_order_payment", {
        p_order_id: orderRow.id,
        p_cf_payment_id: payment?.cf_payment_id
          ? String(payment.cf_payment_id)
          : cashfreeOrderId,
        p_payment_method: payment?.payment_group || "cashfree",
        p_amount: payment?.payment_amount ?? orderRow.total_inr,
        p_raw: event,
      });
      revalidateTag("storefront", { expire: 0 });
    } else if (
      eventType === "PAYMENT_FAILED_WEBHOOK" ||
      eventType === "PAYMENT_USER_DROPPED_WEBHOOK"
    ) {
      const payment = event.data?.payment;
      await adminDb.from("payment_transactions").insert({
        order_id: orderRow.id,
        user_id: orderRow.user_id,
        gateway: "cashfree",
        cashfree_order_id: cashfreeOrderId,
        cf_payment_id: payment?.cf_payment_id
          ? String(payment.cf_payment_id)
          : null,
        amount_inr: payment?.payment_amount ?? orderRow.total_inr,
        status: payment?.payment_status || "FAILED",
        payment_method: payment?.payment_group || null,
        gateway_message:
          payment?.payment_message || `Cashfree event ${eventType}`,
        raw_payload: event,
      });

      await adminDb
        .from("orders")
        .update({ payment_status: "failed" })
        .eq("id", orderRow.id)
        .eq("payment_status", "pending");

      await adminDb.from("order_events").insert({
        order_id: orderRow.id,
        event_type: "payment_failed",
        summary: payment?.payment_message || "Payment attempt failed",
      });
    } else if (eventType === "REFUND_STATUS_WEBHOOK") {
      const refund = event.data?.refund;
      if (refund?.refund_status === "SUCCESS") {
        const isFull =
          Number(refund.refund_amount ?? 0) >= Number(orderRow.total_inr);
        await adminDb
          .from("orders")
          .update({
            payment_status: isFull ? "refunded" : "partially_refunded",
            fulfillment_status: isFull ? "refunded" : undefined,
          })
          .eq("id", orderRow.id);

        await adminDb.from("payment_transactions").insert({
          order_id: orderRow.id,
          user_id: orderRow.user_id,
          gateway: "cashfree",
          cashfree_order_id: cashfreeOrderId,
          cf_payment_id: refund.cf_refund_id ? String(refund.cf_refund_id) : null,
          amount_inr: Number(refund.refund_amount ?? 0),
          status: "REFUNDED",
          payment_method: "refund",
          gateway_message: `Refund ${refund.refund_id || ""} processed`,
          raw_payload: event,
        });

        await adminDb.from("order_events").insert({
          order_id: orderRow.id,
          event_type: "refund_completed",
          summary: `Refund of ₹${refund.refund_amount} completed via Cashfree`,
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Webhook error" },
      { status: 500 }
    );
  }
}
