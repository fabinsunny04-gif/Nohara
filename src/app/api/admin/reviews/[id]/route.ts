import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/supabase/auth-guards";
import { mapProductReviewRow } from "@/lib/reviews";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = (await request.json()) as {
    isApproved?: boolean;
    adminReply?: string | null;
  };

  const patch: Record<string, unknown> = {};
  if (typeof body.isApproved === "boolean") {
    patch.is_approved = body.isApproved;
  }
  if (body.adminReply !== undefined) {
    const cleanReply =
      body.adminReply === null ? "" : String(body.adminReply).trim().slice(0, 1000);
    patch.admin_reply = cleanReply || null;
    patch.admin_replied_at = cleanReply ? new Date().toISOString() : null;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json(
      { error: "No valid fields to update." },
      { status: 400 }
    );
  }

  const { data, error } = await auth.adminDb
    .from("product_reviews")
    .update(patch)
    .eq("id", id)
    .select(
      "id, product_id, product_slug, user_id, reviewer_name, rating, title, body, is_verified_purchase, is_approved, admin_reply, admin_replied_at, created_at, updated_at"
    )
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Review not found." },
      { status: error ? 400 : 404 }
    );
  }

  revalidateTag("storefront", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/collection");
  revalidatePath(`/products/${data.product_slug}`);

  return NextResponse.json({
    review: mapProductReviewRow(data as Record<string, unknown>),
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { data: existing } = await auth.adminDb
    .from("product_reviews")
    .select("id, product_slug")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }

  const { error } = await auth.adminDb
    .from("product_reviews")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  revalidateTag("storefront", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/collection");
  revalidatePath(`/products/${existing.product_slug}`);

  return NextResponse.json({ ok: true });
}
