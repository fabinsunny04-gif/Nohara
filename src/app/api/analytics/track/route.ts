import { NextResponse } from "next/server";
import {
  createAdminClient,
  createPublicSupabaseClient,
} from "@/lib/supabase/admin";
import { getAuthenticatedUserId } from "@/lib/supabase/server";

const ALLOWED_EVENTS = new Set([
  "page_view",
  "product_view",
  "add_to_bag",
  "wishlist_toggle",
  "checkout_started",
  "coupon_applied",
]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      sessionId?: string;
      eventType?: string;
      path?: string;
      productSlug?: string;
      referrer?: string;
      metadata?: Record<string, unknown>;
    };

    const eventType = String(body.eventType || "");
    if (!ALLOWED_EVENTS.has(eventType)) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const db = createAdminClient() || createPublicSupabaseClient();
    if (!db) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    let userId: string | null = null;
    try {
      const authRes = await getAuthenticatedUserId();
      userId = authRes.userId;
    } catch {
      userId = null;
    }

    await db.from("analytics_events").insert({
      session_id: typeof body.sessionId === "string" ? body.sessionId.slice(0, 80) : null,
      user_id: userId,
      event_type: eventType,
      path: typeof body.path === "string" ? body.path.slice(0, 200) : null,
      product_slug:
        typeof body.productSlug === "string" ? body.productSlug.slice(0, 80) : null,
      referrer:
        typeof body.referrer === "string" ? body.referrer.slice(0, 240) : null,
      metadata: body.metadata && typeof body.metadata === "object" ? body.metadata : {},
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
