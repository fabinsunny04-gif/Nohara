import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import type { NoharaProduct } from "@/lib/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const body = (await request.json()) as Partial<NoharaProduct>;
    const updates: Record<string, unknown> = {};

    if (typeof body.name === "string") updates.name = body.name.trim();
    if (typeof body.slug === "string" && body.slug.trim()) {
      updates.slug = body.slug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-");
    }
    if (typeof body.category === "string") updates.category = body.category.trim();
    if (body.priceInr !== undefined) {
      updates.price_inr = Math.max(0, Math.round(Number(body.priceInr)));
    }
    if (body.compareAtPriceInr !== undefined) {
      updates.compare_at_price_inr =
        body.compareAtPriceInr && Number(body.compareAtPriceInr) > 0
          ? Math.round(Number(body.compareAtPriceInr))
          : null;
    }
    if (typeof body.shortDescription === "string")
      updates.short_description = body.shortDescription;
    if (typeof body.editorialNote === "string")
      updates.editorial_note = body.editorialNote;
    if (typeof body.neckline === "string") updates.neckline = body.neckline;
    if (typeof body.sleeveStyle === "string") updates.sleeve_style = body.sleeveStyle;
    if (typeof body.backDetail === "string") updates.back_detail = body.backDetail;
    if (typeof body.fabricNote === "string") updates.fabric_note = body.fabricNote;
    if (typeof body.printPalette === "string") updates.print_palette = body.printPalette;
    if (typeof body.fitGuidance === "string") updates.fit_guidance = body.fitGuidance;
    if (Array.isArray(body.tags)) updates.tags = body.tags;
    if (Array.isArray(body.washCare)) updates.wash_care = body.washCare;
    if (body.featuredOn !== undefined) updates.featured_on = body.featuredOn || null;
    if (typeof body.primaryImage === "string") updates.primary_image = body.primaryImage;
    if (typeof body.hoverImage === "string") updates.hover_image = body.hoverImage;
    if (body.showOnHome !== undefined) updates.show_on_home = Boolean(body.showOnHome);
    if (body.isActive !== undefined) updates.is_active = Boolean(body.isActive);
    if (body.sortOrder !== undefined) updates.sort_order = Number(body.sortOrder);

    const { data: updated, error: updErr } = await auth.adminDb
      .from("products")
      .update(updates)
      .eq("id", id)
      .select("id, slug")
      .single();

    if (updErr || !updated) {
      return NextResponse.json(
        { error: updErr?.message || "Update failed." },
        { status: 400 }
      );
    }

    if (Array.isArray(body.variants)) {
      const varRows = body.variants.map((v) => ({
        product_id: id,
        size: v.size,
        sku: v.sku,
        stock_qty: Math.max(0, Math.floor(Number(v.stockQty ?? 0))),
        price_override_inr: v.priceOverrideInr ?? null,
        is_active: Boolean(v.isActive ?? true),
      }));
      const { error: varErr } = await auth.adminDb
        .from("product_variants")
        .upsert(varRows, { onConflict: "product_id,size" });
      if (varErr) {
        return NextResponse.json({ error: varErr.message }, { status: 400 });
      }
    }

    if (Array.isArray(body.gallery)) {
      await auth.adminDb.from("product_media").delete().eq("product_id", id);
      if (body.gallery.length > 0) {
        const { error: medErr } = await auth.adminDb
          .from("product_media")
          .insert(
            body.gallery.map((m, i) => ({
              product_id: id,
              media_type: m.type,
              src: m.src,
              poster: m.poster || null,
              alt: m.alt || String(updates.name || updated.slug),
              label: m.label || `View ${i + 1}`,
              sort_order: i + 1,
            }))
          );
        if (medErr) {
          return NextResponse.json({ error: medErr.message }, { status: 400 });
        }
      }
    }

    revalidateTag("storefront", { expire: 0 });
    revalidatePath("/");
    revalidatePath("/collection");
    revalidatePath(`/products/${updated.slug}`);

    return NextResponse.json({ ok: true, id, slug: updated.slug });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { error } = await auth.adminDb.from("products").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  revalidateTag("storefront", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/collection");
  return NextResponse.json({ ok: true });
}
