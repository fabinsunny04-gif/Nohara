import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/supabase/auth-guards";
import type { ProductSize } from "@/lib/types";

interface BagSyncItem {
  slug: string;
  size: ProductSize;
  quantity: number;
}

export async function GET() {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("bag_items")
    .select("product_slug, size, quantity")
    .eq("user_id", auth.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    items: (data || []).map((r) => ({
      slug: String(r.product_slug),
      size: String(r.size) as ProductSize,
      quantity: Number(r.quantity),
    })),
  });
}

export async function PUT(request: Request) {
  const auth = await requireUserId();
  if (!auth.ok) return auth.response;

  const body = (await request.json()) as { items?: BagSyncItem[] };
  const incoming = Array.isArray(body.items) ? body.items : [];

  await auth.supabase.from("bag_items").delete().eq("user_id", auth.userId);

  const cleanRows = incoming
    .filter((i) => i.slug && i.size && Number(i.quantity) > 0)
    .map((i) => ({
      user_id: auth.userId,
      product_slug: String(i.slug),
      size: i.size,
      quantity: Math.min(20, Math.floor(Number(i.quantity))),
    }));

  if (cleanRows.length > 0) {
    const { error } = await auth.supabase.from("bag_items").insert(cleanRows);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
  }

  return NextResponse.json({ ok: true });
}
