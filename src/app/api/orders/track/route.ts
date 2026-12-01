import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { mapOrderRow } from "@/lib/store-data";

function normalizePhone(val: string): string {
  const digits = val.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const orderNumber = searchParams.get("order_number")?.trim().toUpperCase() || "";
    const contact = searchParams.get("contact")?.trim() || "";

    if (!orderNumber || !contact) {
      return NextResponse.json(
        { error: "Provide both your order number and email or phone number." },
        { status: 400 }
      );
    }

    const adminDb = createAdminClient();
    if (!adminDb) {
      return NextResponse.json(
        { error: "Order tracking requires Supabase configuration." },
        { status: 503 }
      );
    }

    const { data, error } = await adminDb
      .from("orders")
      .select("*, order_items(*), payment_transactions(*), order_events(*)")
      .eq("order_number", orderNumber)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json(
        { error: "No matching order found." },
        { status: 404 }
      );
    }

    const emailMatch =
      contact.toLowerCase() === String(data.customer_email || "").toLowerCase();
    const phoneMatch =
      normalizePhone(contact).length >= 8 &&
      normalizePhone(contact) === normalizePhone(String(data.customer_phone || ""));

    if (!emailMatch && !phoneMatch) {
      return NextResponse.json(
        { error: "Order number does not match the phone or email entered." },
        { status: 403 }
      );
    }

    const order = mapOrderRow(data as Record<string, unknown>);
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lookup failed" },
      { status: 500 }
    );
  }
}
