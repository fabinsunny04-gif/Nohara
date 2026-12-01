import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import { getAdminProductsPerformance } from "@/lib/admin-analytics";
import { normalizeAnalyticsRange } from "@/lib/admin-analytics-shared";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const range = normalizeAnalyticsRange(searchParams.get("range"));
    const payload = await getAdminProductsPerformance(auth.adminDb, range);
    return NextResponse.json(payload);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load product performance";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
