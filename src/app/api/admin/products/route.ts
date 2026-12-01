import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import { ALL_SIZES } from "@/lib/catalog-defaults";
import {
  formatInr,
  type NoharaProduct,
  type ProductMediaItem,
  type ProductVariant,
} from "@/lib/types";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.adminDb
    .from("products")
    .select("*, product_variants(*), product_media(*)")
    .order("sort_order", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const sizeIdx = new Map(ALL_SIZES.map((s, i) => [s, i]));
  const products: NoharaProduct[] = (data || []).map((row) => {
    const vars: ProductVariant[] = Array.isArray(row.product_variants)
      ? row.product_variants
          .map(
            (v: Record<string, unknown>): ProductVariant => ({
              id: String(v.id),
              size: v.size as NoharaProduct["sizes"][number],
              sku: String(v.sku),
              stockQty: Number(v.stock_qty ?? 0),
              priceOverrideInr:
                v.price_override_inr !== null && v.price_override_inr !== undefined
                  ? Number(v.price_override_inr)
                  : null,
              isActive: Boolean(v.is_active ?? true),
            })
          )
          .sort(
            (a: ProductVariant, b: ProductVariant) =>
              (sizeIdx.get(a.size) ?? 9) - (sizeIdx.get(b.size) ?? 9)
          )
      : [];

    const media: ProductMediaItem[] = Array.isArray(row.product_media)
      ? row.product_media
          .sort(
            (a: Record<string, unknown>, b: Record<string, unknown>) =>
              Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)
          )
          .map(
            (m: Record<string, unknown>): ProductMediaItem => ({
              id: String(m.id),
              type: (m.media_type === "video" ? "video" : "image") as
                | "image"
                | "video",
              src: String(m.src),
              poster: m.poster ? String(m.poster) : undefined,
              alt: String(m.alt ?? ""),
              label: String(m.label ?? "View"),
              sortOrder: Number(m.sort_order ?? 0),
            })
          )
      : [];

    const priceInr = Number(row.price_inr ?? 1499);
    return {
      id: String(row.id),
      slug: String(row.slug),
      name: String(row.name),
      category: String(row.category ?? "Signature Drop"),
      priceInr,
      compareAtPriceInr:
        row.compare_at_price_inr !== null && row.compare_at_price_inr !== undefined
          ? Number(row.compare_at_price_inr)
          : null,
      priceLabel: formatInr(priceInr),
      shortDescription: String(row.short_description ?? ""),
      editorialNote: String(row.editorial_note ?? ""),
      neckline: String(row.neckline ?? ""),
      sleeveStyle: String(row.sleeve_style ?? ""),
      backDetail: String(row.back_detail ?? ""),
      fabricNote: String(row.fabric_note ?? ""),
      printPalette: String(row.print_palette ?? ""),
      fitGuidance: String(row.fit_guidance ?? ""),
      tags: Array.isArray(row.tags) ? row.tags : [],
      sizes: vars.filter((v) => v.isActive).map((v) => v.size),
      variants: vars,
      featuredOn: row.featured_on ? String(row.featured_on) : undefined,
      primaryImage: String(row.primary_image),
      hoverImage: String(row.hover_image || row.primary_image),
      gallery: media,
      washCare: Array.isArray(row.wash_care) ? row.wash_care : [],
      showOnHome: Boolean(row.show_on_home ?? true),
      isActive: Boolean(row.is_active ?? true),
      sortOrder: Number(row.sort_order ?? 0),
    };
  });

  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as Partial<NoharaProduct>;
    const name = String(body.name || "").trim();
    const rawSlug = String(body.slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    if (!name || !rawSlug || !body.primaryImage) {
      return NextResponse.json(
        { error: "Product name, slug, and primary image are required." },
        { status: 400 }
      );
    }

    const priceInr = Math.max(0, Math.round(Number(body.priceInr ?? 1499)));
    const compareAt =
      body.compareAtPriceInr && Number(body.compareAtPriceInr) > 0
        ? Math.round(Number(body.compareAtPriceInr))
        : null;

    const { data: created, error: prodErr } = await auth.adminDb
      .from("products")
      .insert({
        slug: rawSlug,
        name,
        category: String(body.category || "Signature Drop"),
        price_inr: priceInr,
        compare_at_price_inr: compareAt,
        short_description: String(body.shortDescription || ""),
        editorial_note: String(body.editorialNote || ""),
        neckline: String(body.neckline || ""),
        sleeve_style: String(body.sleeveStyle || ""),
        back_detail: String(body.backDetail || ""),
        fabric_note: String(
          body.fabricNote || "100% breathable hand-block printed cotton"
        ),
        print_palette: String(body.printPalette || ""),
        fit_guidance: String(body.fitGuidance || ""),
        tags: Array.isArray(body.tags) ? body.tags : [],
        wash_care: Array.isArray(body.washCare) ? body.washCare : [],
        featured_on: body.featuredOn ? String(body.featuredOn) : null,
        primary_image: String(body.primaryImage),
        hover_image: String(body.hoverImage || body.primaryImage),
        show_on_home: body.showOnHome ?? true,
        is_active: body.isActive ?? true,
        sort_order: Number(body.sortOrder ?? 99),
      })
      .select("id, slug")
      .single();

    if (prodErr || !created) {
      return NextResponse.json(
        { error: prodErr?.message || "Failed to create product." },
        { status: 400 }
      );
    }

    const codePrefix = rawSlug.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    const incomingVariants = body.variants?.length
      ? body.variants
      : ALL_SIZES.map((s) => ({
          size: s,
          sku: `NHR-${codePrefix}-${s}`,
          stockQty: 15,
          priceOverrideInr: null,
          isActive: true,
        }));

    await auth.adminDb.from("product_variants").insert(
      incomingVariants.map((v) => ({
        product_id: created.id,
        size: v.size,
        sku: v.sku || `NHR-${codePrefix}-${v.size}`,
        stock_qty: Math.max(0, Math.floor(Number(v.stockQty ?? 0))),
        price_override_inr: v.priceOverrideInr ?? null,
        is_active: v.isActive ?? true,
      }))
    );

    const gallery = body.gallery?.length
      ? body.gallery
      : [
          {
            type: "image" as const,
            src: String(body.primaryImage),
            alt: name,
            label: "Front view",
          },
        ];

    await auth.adminDb.from("product_media").insert(
      gallery.map((m, i) => ({
        product_id: created.id,
        media_type: m.type,
        src: m.src,
        poster: m.poster || null,
        alt: m.alt || name,
        label: m.label || `View ${i + 1}`,
        sort_order: i + 1,
      }))
    );

    revalidateTag("storefront", { expire: 0 });
    revalidatePath("/");
    revalidatePath("/collection");
    revalidatePath(`/products/${created.slug}`);

    return NextResponse.json({ id: created.id, slug: created.slug }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Create failed" },
      { status: 500 }
    );
  }
}
