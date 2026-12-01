import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import { getStorefrontDataUncached } from "@/lib/store-data";
import type {
  CommunitySpotlightItem,
  FaqItem,
  ReelShowcaseItem,
  SizeGuideRow,
  StoreSettings,
} from "@/lib/types";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const data = await getStorefrontDataUncached();
  return NextResponse.json({
    settings: data.settings,
    sizeGuideRows: data.sizeGuideRows,
    reels: data.reels,
    spotlights: data.spotlights,
    faqs: data.faqs,
    dataSource: data.dataSource,
  });
}

export async function PUT(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      settings?: StoreSettings;
      sizeGuideRows?: SizeGuideRow[];
      reels?: ReelShowcaseItem[];
      spotlights?: CommunitySpotlightItem[];
      faqs?: FaqItem[];
    };

    if (body.settings) {
      const s = body.settings;
      const { error } = await auth.adminDb.from("store_settings").upsert(
        {
          id: 1,
          brand_name: s.brandName,
          tagline: s.tagline,
          contact_email: s.contactEmail,
          instagram_url: s.instagramUrl,
          shipping_fee_inr: Math.max(0, Math.round(Number(s.shippingFeeInr))),
          free_shipping_threshold_inr: Math.max(
            0,
            Math.round(Number(s.freeShippingThresholdInr))
          ),
          shipping_timeline: s.shippingTimeline,
          return_window: s.returnWindow,
          gst_percent: Number(s.gstPercent),
          announcement_items: s.announcementItems,
          hero_desktop_url: s.heroDesktopUrl,
          hero_mobile_url: s.heroMobileUrl,
        },
        { onConflict: "id" }
      );
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (Array.isArray(body.sizeGuideRows)) {
      const { error } = await auth.adminDb.from("size_guide_rows").upsert(
        body.sizeGuideRows.map((r, idx) => ({
          size: r.size,
          chest: r.chest,
          waist: r.waist,
          length: r.length,
          sort_order: idx + 1,
        })),
        { onConflict: "size" }
      );
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (Array.isArray(body.reels)) {
      const { error } = await auth.adminDb.from("reels").upsert(
        body.reels.map((r, idx) => ({
          id: r.id || `reel-${idx + 1}`,
          title: r.title,
          subtitle: r.subtitle,
          video_src: r.videoSrc,
          poster_src: r.posterSrc,
          product_slug: r.productSlug,
          credit: r.credit,
          sort_order: idx + 1,
          is_active: r.isActive ?? true,
        })),
        { onConflict: "id" }
      );
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (Array.isArray(body.spotlights)) {
      await auth.adminDb.from("community_spotlights").delete().neq("handle", "");
      if (body.spotlights.length > 0) {
        const { error } = await auth.adminDb.from("community_spotlights").insert(
          body.spotlights.map((sp, idx) => ({
            handle: sp.handle,
            metric: sp.metric,
            image: sp.image,
            alt: sp.alt,
            product_slug: sp.productSlug,
            note: sp.note,
            sort_order: idx + 1,
            is_active: sp.isActive ?? true,
          }))
        );
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      }
    }

    if (Array.isArray(body.faqs)) {
      await auth.adminDb.from("faqs").delete().neq("question", "");
      if (body.faqs.length > 0) {
        const { error } = await auth.adminDb.from("faqs").insert(
          body.faqs.map((f, idx) => ({
            question: f.question,
            answer: f.answer,
            sort_order: idx + 1,
            is_active: f.isActive ?? true,
          }))
        );
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      }
    }

    revalidateTag("storefront", { expire: 0 });
    revalidatePath("/", "layout");
    revalidatePath("/collection");
    revalidatePath("/privacy");
    revalidatePath("/terms");

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "CMS update failed" },
      { status: 500 }
    );
  }
}
