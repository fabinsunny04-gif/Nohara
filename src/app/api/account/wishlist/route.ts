import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/supabase/auth-guards";

export async function GET() {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("wishlists")
    .select("product_slug")
    .eq("user_id", auth.userId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    slugs: (data || []).map((r) => String(r.product_slug)),
  });
}

export async function POST(request: Request) {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;

  const body = (await request.json()) as {
    slug?: string;
    slugs?: string[];
  };

  const toUpsert = Array.isArray(body.slugs)
    ? body.slugs
    : body.slug
      ? [body.slug]
      : [];

  if (toUpsert.length > 0) {
    const rows = toUpsert
      .filter((s) => typeof s === "string" && s.trim().length > 0)
      .map((s) => ({
        user_id: auth.userId,
        product_slug: s.trim(),
      }));

    if (rows.length > 0) {
      const { error } = await auth.supabase
        .from("wishlists")
        .upsert(rows, { onConflict: "user_id,product_slug", ignoreDuplicates: true });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
    }
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug")?.trim() || "";
  if (!slug) {
    return NextResponse.json({ error: "slug is required" }, { status: 400 });
  }

  const { error } = await auth.supabase
    .from("wishlists")
    .delete()
    .eq("user_id", auth.userId)
    .eq("product_slug", slug);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
