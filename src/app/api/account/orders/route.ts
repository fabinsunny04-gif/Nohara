import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/auth-guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { mapOrderRow } from "@/lib/store-data";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const adminDb = createAdminClient();
  const userDb = await createServerSupabaseClient();
  const client = adminDb || userDb;

  if (!client) {
    return NextResponse.json({ orders: [] });
  }

  let query = client
    .from("orders")
    .select("*, order_items(*), payment_transactions(*), order_events(*)")
    .order("created_at", { ascending: false });

  if (adminDb && auth.profile.email) {
    query = query.or(
      `user_id.eq.${auth.userId},customer_email.ilike.${auth.profile.email}`
    );
  } else {
    query = query.eq("user_id", auth.userId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const orders = (data || []).map((row) =>
    mapOrderRow(row as Record<string, unknown>)
  );

  return NextResponse.json({ orders });
}
