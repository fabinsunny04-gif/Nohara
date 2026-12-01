import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/auth-guards";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const adminDb = createAdminClient();
  if (!adminDb) {
    return NextResponse.json(
      { error: "Database service configuration missing." },
      { status: 500 }
    );
  }

  const { id } = await context.params;
  const { data: existing, error: fetchErr } = await adminDb
    .from("product_reviews")
    .select("id, user_id, product_slug")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }

  if (existing.user_id !== auth.userId && auth.profile.role !== "admin") {
    return NextResponse.json(
      { error: "You can only delete your own review." },
      { status: 403 }
    );
  }

  const { error: deleteErr } = await adminDb
    .from("product_reviews")
    .delete()
    .eq("id", id);

  if (deleteErr) {
    return NextResponse.json({ error: deleteErr.message }, { status: 400 });
  }

  revalidateTag("storefront", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/collection");
  revalidatePath(`/products/${existing.product_slug}`);

  return NextResponse.json({ ok: true });
}
