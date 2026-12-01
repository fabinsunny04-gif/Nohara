#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim().toLowerCase();

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment (.env.local)."
  );
  process.exit(1);
}

const BUCKET = "nohara-media";
const PUBLIC_DIR = path.resolve(process.cwd(), "public");
const IMAGE_DIRS = ["products", "hero", "editorial", "brand"];
const seed = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), "src/lib/catalog-seed.json"), "utf8")
);

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function getContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".webp") return "image/webp";
  if (ext === ".png") return "image/png";
  return "image/jpeg";
}

async function ensureBucket() {
  const { data: existing } = await supabase.storage.getBucket(BUCKET);
  if (!existing) {
    const { error } = await supabase.storage.createBucket(BUCKET, {
      public: true,
      fileSizeLimit: 5242880,
      allowedMimeTypes: ["image/webp", "image/jpeg", "image/png"],
    });
    if (error) throw new Error(`Bucket creation failed: ${error.message}`);
    console.log(`Created bucket "${BUCKET}".`);
  } else {
    console.log(`Bucket "${BUCKET}" verified.`);
  }
}

async function uploadImages() {
  const urlMap = new Map();

  for (const dirName of IMAGE_DIRS) {
    const absDir = path.join(PUBLIC_DIR, dirName);
    if (!fs.existsSync(absDir)) continue;
    const files = fs.readdirSync(absDir).sort();
    for (const fileName of files) {
      const ext = path.extname(fileName).toLowerCase();
      if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) continue;
      const absFile = path.join(absDir, fileName);
      if (!fs.statSync(absFile).isFile()) continue;

      const storageKey = `${dirName}/${fileName}`;
      const localPath = `/${storageKey}`;
      const bytes = fs.readFileSync(absFile);

      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(storageKey, bytes, {
          contentType: getContentType(absFile),
          cacheControl: "31536000",
          upsert: true,
        });

      if (error) {
        throw new Error(`Upload failed for ${storageKey}: ${error.message}`);
      }

      const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(storageKey);
      urlMap.set(localPath, pub.publicUrl);
      console.log(`  Uploaded ${localPath} -> ${pub.publicUrl}`);
    }
  }

  return urlMap;
}

function resolveMedia(urlMap, src) {
  if (!src) return src;
  // Intentionally keep /reels/*.mp4 local in public/reels/ to minimize Supabase egress
  if (src.startsWith("/reels/")) return src;
  return urlMap.get(src) || src;
}

async function seedDatabase(urlMap) {
  const settings = seed.DEFAULT_STORE_SETTINGS;
  const { error: settingsErr } = await supabase.from("store_settings").upsert(
    {
      id: 1,
      brand_name: settings.brandName,
      tagline: settings.tagline,
      contact_email: settings.contactEmail,
      instagram_url: settings.instagramUrl,
      shipping_fee_inr: settings.shippingFeeInr,
      free_shipping_threshold_inr: settings.freeShippingThresholdInr,
      shipping_timeline: settings.shippingTimeline,
      return_window: settings.returnWindow,
      gst_percent: settings.gstPercent,
      announcement_items: settings.announcementItems,
      hero_desktop_url: resolveMedia(urlMap, settings.heroDesktopUrl),
      hero_mobile_url: resolveMedia(urlMap, settings.heroMobileUrl),
    },
    { onConflict: "id" }
  );
  if (settingsErr) throw new Error(`store_settings error: ${settingsErr.message}`);
  console.log("Seeded store_settings.");

  const { error: sizeErr } = await supabase.from("size_guide_rows").upsert(
    seed.DEFAULT_SIZE_GUIDE_ROWS.map((r, i) => ({
      size: r.size,
      chest: r.chest,
      waist: r.waist,
      length: r.length,
      sort_order: r.sortOrder ?? i + 1,
    })),
    { onConflict: "size" }
  );
  if (sizeErr) throw new Error(`size_guide_rows error: ${sizeErr.message}`);
  console.log(`Seeded ${seed.DEFAULT_SIZE_GUIDE_ROWS.length} size_guide_rows.`);

  for (let idx = 0; idx < seed.DEFAULT_PRODUCTS.length; idx++) {
    const p = seed.DEFAULT_PRODUCTS[idx];
    const { data: prodRow, error: prodErr } = await supabase
      .from("products")
      .upsert(
        {
          slug: p.slug,
          name: p.name,
          category: p.category,
          price_inr: p.priceInr,
          compare_at_price_inr: p.compareAtPriceInr ?? null,
          short_description: p.shortDescription,
          editorial_note: p.editorialNote,
          neckline: p.neckline,
          sleeve_style: p.sleeveStyle,
          back_detail: p.backDetail,
          fabric_note: p.fabricNote,
          print_palette: p.printPalette,
          fit_guidance: p.fitGuidance,
          tags: p.tags,
          wash_care: p.washCare,
          featured_on: p.featuredOn ?? null,
          primary_image: resolveMedia(urlMap, p.primaryImage),
          hover_image: resolveMedia(urlMap, p.hoverImage),
          show_on_home: p.showOnHome ?? true,
          is_active: p.isActive ?? true,
          sort_order: p.sortOrder ?? idx + 1,
        },
        { onConflict: "slug" }
      )
      .select("id, slug")
      .single();

    if (prodErr) throw new Error(`product ${p.slug} error: ${prodErr.message}`);

    const variants = (p.variants || []).map((v) => ({
      product_id: prodRow.id,
      size: v.size,
      sku: v.sku,
      stock_qty: v.stockQty,
      price_override_inr: v.priceOverrideInr ?? null,
      is_active: v.isActive ?? true,
    }));

    const { error: varErr } = await supabase
      .from("product_variants")
      .upsert(variants, { onConflict: "product_id,size" });
    if (varErr) throw new Error(`variants ${p.slug} error: ${varErr.message}`);

    // Replace gallery media deterministically on re-seed
    const { error: delMediaErr } = await supabase
      .from("product_media")
      .delete()
      .eq("product_id", prodRow.id);
    if (delMediaErr) throw new Error(`media delete ${p.slug}: ${delMediaErr.message}`);

    const mediaRows = (p.gallery || []).map((m, mIdx) => ({
      product_id: prodRow.id,
      media_type: m.type,
      src: resolveMedia(urlMap, m.src),
      poster: m.poster ? resolveMedia(urlMap, m.poster) : null,
      alt: m.alt,
      label: m.label,
      sort_order: mIdx + 1,
    }));

    if (mediaRows.length > 0) {
      const { error: insMediaErr } = await supabase
        .from("product_media")
        .insert(mediaRows);
      if (insMediaErr) throw new Error(`media insert ${p.slug}: ${insMediaErr.message}`);
    }
  }
  console.log(`Seeded ${seed.DEFAULT_PRODUCTS.length} products, variants, and gallery media.`);

  const { error: reelsErr } = await supabase.from("reels").upsert(
    seed.DEFAULT_REELS.map((r, idx) => ({
      id: r.id,
      title: r.title,
      subtitle: r.subtitle,
      video_src: r.videoSrc,
      poster_src: resolveMedia(urlMap, r.posterSrc),
      product_slug: r.productSlug,
      credit: r.credit,
      sort_order: r.sortOrder ?? idx + 1,
      is_active: r.isActive ?? true,
    })),
    { onConflict: "id" }
  );
  if (reelsErr) throw new Error(`reels error: ${reelsErr.message}`);
  console.log(`Seeded ${seed.DEFAULT_REELS.length} reels (videos kept in /public/reels/).`);

  // Clean re-seed spotlights & faqs if empty
  const { count: spotCount } = await supabase
    .from("community_spotlights")
    .select("*", { count: "exact", head: true });
  if (!spotCount) {
    const { error: spotErr } = await supabase.from("community_spotlights").insert(
      seed.DEFAULT_SPOTLIGHTS.map((s, idx) => ({
        handle: s.handle,
        metric: s.metric,
        image: resolveMedia(urlMap, s.image),
        alt: s.alt,
        product_slug: s.productSlug,
        note: s.note,
        sort_order: s.sortOrder ?? idx + 1,
        is_active: s.isActive ?? true,
      }))
    );
    if (spotErr) throw new Error(`spotlights error: ${spotErr.message}`);
    console.log(`Seeded ${seed.DEFAULT_SPOTLIGHTS.length} community_spotlights.`);
  }

  const { count: faqCount } = await supabase
    .from("faqs")
    .select("*", { count: "exact", head: true });
  if (!faqCount) {
    const { error: faqErr } = await supabase.from("faqs").insert(
      seed.DEFAULT_FAQS.map((f, idx) => ({
        question: f.question,
        answer: f.answer,
        sort_order: f.sortOrder ?? idx + 1,
        is_active: f.isActive ?? true,
      }))
    );
    if (faqErr) throw new Error(`faqs error: ${faqErr.message}`);
    console.log(`Seeded ${seed.DEFAULT_FAQS.length} faqs.`);
  }

  const starterCoupons = [
    {
      code: "NOHARA10",
      description: "10% off across all signature short kurtis (up to ₹300)",
      discount_type: "percent",
      discount_value: 10,
      min_order_inr: 999,
      max_discount_inr: 300,
      is_active: true,
    },
    {
      code: "WELCOME200",
      description: "Flat ₹200 off orders above ₹1,499",
      discount_type: "fixed",
      discount_value: 200,
      min_order_inr: 1499,
      max_discount_inr: null,
      is_active: true,
    },
  ];

  const { error: couponErr } = await supabase
    .from("coupons")
    .upsert(starterCoupons, { onConflict: "code", ignoreDuplicates: true });
  if (couponErr) throw new Error(`coupons error: ${couponErr.message}`);
  console.log("Seeded starter coupons (NOHARA10, WELCOME200).");

  if (ADMIN_EMAIL) {
    const { data: adminProfile } = await supabase
      .from("profiles")
      .select("id, email, role")
      .ilike("email", ADMIN_EMAIL)
      .maybeSingle();

    if (adminProfile) {
      const { error: promoErr } = await supabase
        .from("profiles")
        .update({ role: "admin" })
        .eq("id", adminProfile.id);
      if (promoErr) {
        throw new Error(`Failed to promote ${adminProfile.email} to admin: ${promoErr.message}`);
      }
      console.log(`Promoted ${adminProfile.email} to role = 'admin'.`);
    } else {
      console.log(
        `Note: ${ADMIN_EMAIL} has not registered yet. Sign up first, then re-run seed or promote via SQL.`
      );
    }
  }
}

async function main() {
  console.log("Starting Nohara -> Supabase migration...");
  await ensureBucket();
  const urlMap = await uploadImages();
  await seedDatabase(urlMap);
  console.log("Migration complete!");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
