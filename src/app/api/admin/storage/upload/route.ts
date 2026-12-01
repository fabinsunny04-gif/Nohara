import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guards";

const ALLOWED_TYPES = new Set(["image/webp", "image/jpeg", "image/png"]);
const ALLOWED_FOLDERS = new Set(["products", "hero", "editorial", "brand"]);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") || "products");
    const folder = ALLOWED_FOLDERS.has(folderRaw) ? folderRaw : "products";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Image file is required." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only WebP, JPEG, or PNG images are supported." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image exceeds 5 MB limit." },
        { status: 400 }
      );
    }

    const ext =
      file.type === "image/webp"
        ? "webp"
        : file.type === "image/png"
          ? "png"
          : "jpg";
    const safeBase = file.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48);

    const storagePath = `${folder}/${Date.now()}-${safeBase || "upload"}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const { error } = await auth.adminDb.storage
      .from("nohara-media")
      .upload(storagePath, bytes, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const { data: pub } = auth.adminDb.storage
      .from("nohara-media")
      .getPublicUrl(storagePath);

    return NextResponse.json({
      publicUrl: pub.publicUrl,
      storagePath,
      bytes: file.size,
      contentType: file.type,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
