import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import { mapOrderRow } from "@/lib/store-data";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status")?.trim() || "all";
  const paymentStatus = searchParams.get("paymentStatus")?.trim() || "all";
  const queryText = searchParams.get("q")?.trim().toLowerCase() || "";

  let q = auth.adminDb
    .from("orders")
    .select("*, order_items(*), payment_transactions(*), order_events(*)")
    .order("created_at", { ascending: false })
    .limit(200);

  if (status && status !== "all") {
    q = q.eq("fulfillment_status", status);
  }
  if (paymentStatus && paymentStatus !== "all") {
    q = q.eq("payment_status", paymentStatus);
  }

  const { data, error } = await q;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let orders = (data || []).map((r) => mapOrderRow(r as Record<string, unknown>));

  if (queryText) {
    orders = orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(queryText) ||
        o.customerName.toLowerCase().includes(queryText) ||
        o.customerEmail.toLowerCase().includes(queryText) ||
        o.customerPhone.includes(queryText) ||
        (o.trackingNumber || "").toLowerCase().includes(queryText)
    );
  }

  return NextResponse.json({ orders });
}
