import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import { getAdminRevenueDetails } from "@/lib/admin-analytics";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const payload = await getAdminRevenueDetails(auth.adminDb);
    return NextResponse.json(payload);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load revenue ledger";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
