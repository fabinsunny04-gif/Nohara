"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { Plus, Trash, ArrowUp, ArrowDown, X, Eye } from "@phosphor-icons/react";
import {
  ALL_SIZES,
  formatInr,
  type NoharaProduct,
  type ProductMediaItem,
  type ProductSilhouetteTag,
  type ProductVariant,
} from "@/lib/types";
import { CompressedImageUploader } from "./CompressedImageUploader";
import { ProductDetailClient } from "@/components/ProductDetailClient";

const DEFAULT_TAGS: ProductSilhouetteTag[] = [
  "Bell sleeves",
  "Halter neck",
  "Noodle strap",
  "Corset back",
];

function createEmptyProduct(): NoharaProduct {
  return {
    slug: "",
    name: "",
    category: "Signature Drop",
    priceInr: 1499,
    compareAtPriceInr: 1799,
    priceLabel: "₹1,499",
    shortDescription: "",
    editorialNote: "",
    neckline: "",
    sleeveStyle: "",
    backDetail: "",
    fabricNote: "100% breathable hand-block printed cotton",
    printPalette: "",
    fitGuidance: "",
    tags: ["Bell sleeves", "Corset back"],
    sizes: ALL_SIZES,
    variants: ALL_SIZES.map((size) => ({
      size,
      sku: `NHR-NEW-${size}`,
      stockQty: 15,
      priceOverrideInr: null,
      isActive: true,
    })),
    primaryImage: "",
    hoverImage: "",
    gallery: [],
    washCare: [
      "Gentle cold hand wash separately",
      "Dry flat in shade",
    ],
    showOnHome: true,
    isActive: true,
  };
}

export function AdminProductsPanel({
  products,
  onReload,
}: {
  products: NoharaProduct[];
  onReload: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<NoharaProduct | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [washCareText, setWashCareText] = useState("");
  const [newTagInput, setNewTagInput] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  const availableTags = useMemo(() => {
    const seen = new Set<string>();
    const list: ProductSilhouetteTag[] = [];
    const pushUnique = (tag: string) => {
      const clean = tag.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(clean);
      }
    };
    DEFAULT_TAGS.forEach(pushUnique);
    products.forEach((p) => (p.tags || []).forEach(pushUnique));
    if (editing) (editing.tags || []).forEach(pushUnique);
    return list;
  }, [products, editing]);

  const previewProduct: NoharaProduct | null = useMemo(() => {
    if (!editing) return null;
    const priceInr = Math.max(0, Number(editing.priceInr || 0));
    const firstGalleryImg =
      editing.gallery.find((m) => m.type === "image" && m.src)?.src || "";
    const effectivePrimary =
      editing.primaryImage.trim() || firstGalleryImg || "/products/kalyani-front.jpg";
    const effectiveHover = editing.hoverImage.trim() || effectivePrimary;
    const effectiveGallery: ProductMediaItem[] =
      editing.gallery.length > 0
        ? editing.gallery.map((m) => ({
            ...m,
            src: m.src || effectivePrimary,
          }))
        : [
            {
              type: "image",
              src: effectivePrimary,
              alt: editing.name || "Product preview",
              label: "Front view",
            },
          ];

    return {
      ...editing,
      slug: editing.slug.trim() || "preview-kurti",
      name: editing.name.trim() || "Untitled Short Kurti",
      category: editing.category.trim() || "Signature Drop",
      priceInr,
      priceLabel: formatInr(priceInr),
      shortDescription:
        editing.shortDescription.trim() ||
        "Short kurti description will appear here.",
      editorialNote:
        editing.editorialNote.trim() ||
        "Editorial story and styling note will appear here.",
      neckline: editing.neckline.trim() || "—",
      sleeveStyle: editing.sleeveStyle.trim() || "—",
      backDetail: editing.backDetail.trim() || "—",
      printPalette: editing.printPalette.trim() || "—",
      fitGuidance:
        editing.fitGuidance.trim() ||
        "Custom contoured fit across sizes XS–XXL.",
      fabricNote:
        editing.fabricNote.trim() || "100% breathable hand-block printed cotton",
      primaryImage: effectivePrimary,
      hoverImage: effectiveHover,
      gallery: effectiveGallery,
      washCare: washCareText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    };
  }, [editing, washCareText]);

  const openEditor = (prod: NoharaProduct | null) => {
    setFeedback("");
    setNewTagInput("");
    setShowPreview(false);
    if (!prod) {
      const fresh = createEmptyProduct();
      setEditing(fresh);
      setWashCareText(fresh.washCare.join("\n"));
      setIsNew(true);
    } else {
      const normalizedVariants: ProductVariant[] = ALL_SIZES.map((s) => {
        const existing = prod.variants?.find((v) => v.size === s);
        return (
          existing || {
            size: s,
            sku: `NHR-${prod.slug.toUpperCase().slice(0, 8)}-${s}`,
            stockQty: 15,
            priceOverrideInr: null,
            isActive: true,
          }
        );
      });
      setEditing({
        ...prod,
        variants: normalizedVariants,
        gallery: [...prod.gallery],
      });
      setWashCareText(prod.washCare.join("\n"));
      setIsNew(false);
    }
  };

  const toggleTag = (tag: ProductSilhouetteTag) => {
    if (!editing) return;
    const has = editing.tags.some(
      (t) => t.toLowerCase() === tag.toLowerCase()
    );
    setEditing({
      ...editing,
      tags: has
        ? editing.tags.filter((t) => t.toLowerCase() !== tag.toLowerCase())
        : [...editing.tags, tag],
    });
  };

  const addCustomTag = () => {
    if (!editing) return;
    const clean = newTagInput.trim();
    if (!clean) return;
    const exists = editing.tags.some(
      (t) => t.toLowerCase() === clean.toLowerCase()
    );
    if (!exists) {
      setEditing({
        ...editing,
        tags: [...editing.tags, clean],
      });
    }
    setNewTagInput("");
  };

  const updateVariant = (
    idx: number,
    patch: Partial<ProductVariant>
  ) => {
    if (!editing || !editing.variants) return;
    const next = [...editing.variants];
    next[idx] = { ...next[idx], ...patch };
    setEditing({ ...editing, variants: next });
  };

  const addUploadedPhotoToGallery = (publicUrl: string) => {
    if (!editing) return;
    const nextGallery: ProductMediaItem[] = [
      ...editing.gallery,
      {
        type: "image",
        src: publicUrl,
        alt: `${editing.name || "Nohara kurti"} view ${editing.gallery.length + 1}`,
        label:
          editing.gallery.length === 0
            ? "Front view"
            : `View ${editing.gallery.length + 1}`,
      },
    ];
    const nextPrimary = editing.primaryImage.trim() || publicUrl;
    const nextHover =
      editing.hoverImage.trim() ||
      (editing.primaryImage.trim() && editing.primaryImage.trim() !== publicUrl
        ? publicUrl
        : "");
    setEditing({
      ...editing,
      primaryImage: nextPrimary,
      hoverImage: nextHover,
      gallery: nextGallery,
    });
  };

  const moveGalleryItem = (idx: number, dir: -1 | 1) => {
    if (!editing) return;
    const target = idx + dir;
    if (target < 0 || target >= editing.gallery.length) return;
    const next = [...editing.gallery];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setEditing({ ...editing, gallery: next });
  };

  const removeGalleryItem = (idx: number) => {
    if (!editing) return;
    const removed = editing.gallery[idx];
    const next = editing.gallery.filter((_, i) => i !== idx);
    const remainingImages = next.filter((m) => m.type === "image" && m.src);
    const nextPrimary =
      removed && editing.primaryImage === removed.src
        ? remainingImages[0]?.src || ""
        : editing.primaryImage;
    const nextHover =
      removed && editing.hoverImage === removed.src
        ? remainingImages[1]?.src || ""
        : editing.hoverImage;
    setEditing({
      ...editing,
      primaryImage: nextPrimary,
      hoverImage: nextHover,
      gallery: next,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;

    const firstImg =
      editing.gallery.find((m) => m.type === "image" && m.src)?.src || "";
    const resolvedPrimary = editing.primaryImage.trim() || firstImg;
    if (!resolvedPrimary) {
      setFeedback("Please upload at least one product image before saving.");
      return;
    }

    setBusy(true);
    setFeedback("");

    const payload: Partial<NoharaProduct> = {
      ...editing,
      primaryImage: resolvedPrimary,
      hoverImage: editing.hoverImage.trim() || resolvedPrimary,
      washCare: washCareText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    try {
      const url = isNew
        ? "/api/admin/products"
        : `/api/admin/products/${editing.id}`;
      const method = isNew ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback(data.error || "Save failed");
        return;
      }
      await onReload();
      setEditing(null);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (prod: NoharaProduct) => {
    if (!prod.id || !confirm(`Delete "${prod.name}"?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/products/${prod.id}`, {
        method: "DELETE",
      });
      if (res.ok) await onReload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-editorial heading-4 text-[#141211]">
            Products, Variants & Compressed Storage Upload
          </h2>
          <p className="caption-5 text-[#5C554F]">
            Uploaded product photos are automatically compressed in-browser to sharp WebP before storing in Supabase.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openEditor(null)}
          className="btn-main button-sm"
        >
          <Plus size={15} weight="bold" />
          <span>Add new product</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map((p) => {
          const totalStock = (p.variants || []).reduce(
            (s, v) => s + (v.isActive ? v.stockQty : 0),
            0
          );
          return (
            <div
              key={p.id || p.slug}
              className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] flex gap-3.5 items-start"
            >
              <div className="relative w-20 h-28 rounded-lg overflow-hidden shrink-0 bg-[#EFE6D8]">
                {p.primaryImage && (
                  <Image
                    src={p.primaryImage}
                    alt={p.name}
                    fill
                    sizes="90px"
                    className="object-cover"
                  />
                )}
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase tracking-wider text-[#42050A]">
                      {p.category}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded ${
                        p.isActive !== false
                          ? "bg-[#EBF6EE] text-[#1D5C31]"
                          : "bg-[#FBECEC] text-[#8B1A22]"
                      }`}
                    >
                      {p.isActive !== false ? "Active" : "Hidden"}
                    </span>
                  </div>
                  <h3 className="title-4 text-[#141211] truncate mt-0.5">
                    {p.name}
                  </h3>
                  <p className="text-sm font-semibold text-[#42050A]">
                    {formatInr(p.priceInr)}
                  </p>
                  <p className="text-[11px] text-[#5C554F] mt-0.5">
                    Stock across sizes: <strong>{totalStock}</strong> ·{" "}
                    {p.showOnHome !== false ? "On home" : "Archive only"}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEditor(p)}
                    className="btn-secondary button-xs flex-1 justify-center"
                  >
                    Edit & Stock
                  </button>
                  {p.id && (
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      aria-label={`Delete ${p.name}`}
                      className="p-1.5 rounded border border-[#E6DDD1] bg-[#FFFFFF] text-[#8B1A22] hover:bg-[#FBECEC] cursor-pointer"
                    >
                      <Trash size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Product Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#141211]/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-3xl h-dvh bg-[#FFFFFF] flex flex-col overflow-hidden"
          >
            <div className="shrink-0 flex items-start justify-between gap-4 px-4 sm:px-7 py-4 border-b border-[#E6DDD1] bg-[#FFFFFF]">
              <div>
                <span className="caption-5 uppercase tracking-widest text-[#42050A]">
                  {isNew ? "CREATE PRODUCT" : "EDIT PRODUCT & INVENTORY"}
                </span>
                <h2 className="font-editorial heading-4 text-[#141211] mt-1">
                  {editing.name || "New Kurti"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-2 rounded border border-[#E6DDD1] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-5 flex flex-col gap-5">
            {feedback && (
              <div className="p-3 rounded-lg bg-[#FBECEC] border border-[#E8BFC2] text-xs text-[#8B1A22]">
                {feedback}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="caption-5 block mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
              <div>
                <label className="caption-5 block mb-1">URL Slug *</label>
                <input
                  type="text"
                  required
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  placeholder="kalyani"
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] font-mono text-xs"
                />
              </div>
              <div>
                <label className="caption-5 block mb-1">Selling Price (INR) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editing.priceInr}
                  onChange={(e) =>
                    setEditing({ ...editing, priceInr: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
              <div>
                <label className="caption-5 block mb-1">
                  Compare-at / MRP (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.compareAtPriceInr ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      compareAtPriceInr: e.target.value
                        ? Number(e.target.value)
                        : null,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
              <div>
                <label className="caption-5 block mb-1">Category</label>
                <input
                  type="text"
                  value={editing.category}
                  onChange={(e) =>
                    setEditing({ ...editing, category: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
              <div>
                <label className="caption-5 block mb-1">Featured creator(s)</label>
                <input
                  type="text"
                  value={editing.featuredOn || ""}
                  onChange={(e) =>
                    setEditing({ ...editing, featuredOn: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isActive !== false}
                  onChange={(e) =>
                    setEditing({ ...editing, isActive: e.target.checked })
                  }
                />
                <span>Published on Storefront</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.showOnHome !== false}
                  onChange={(e) =>
                    setEditing({ ...editing, showOnHome: e.target.checked })
                  }
                />
                <span>Show on Home Page grid</span>
              </label>
            </div>

            <div>
              <span className="caption-5 block mb-1.5">Silhouette filter tags</span>
              <div className="flex flex-wrap gap-2">
                {availableTags.map((tag) => {
                  const selected = editing.tags.some(
                    (t) => t.toLowerCase() === tag.toLowerCase()
                  );
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-3 py-1 rounded-full text-xs border cursor-pointer transition-colors ${
                        selected
                          ? "bg-[#42050A] border-[#42050A] text-[#FAF7F2]"
                          : "bg-[#FAF7F2] border-[#D4C8B8] text-[#141211] hover:border-[#42050A]/50"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2 mt-2.5">
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomTag();
                    }
                  }}
                  placeholder="Add new silhouette tag (e.g. Square neck)"
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-xs focus-ring"
                />
                <button
                  type="button"
                  onClick={addCustomTag}
                  disabled={!newTagInput.trim()}
                  className="btn-secondary button-xs shrink-0 disabled:opacity-45"
                >
                  <Plus size={13} weight="bold" />
                  <span>Add tag</span>
                </button>
              </div>
            </div>

            {/* Descriptions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="caption-5 block mb-1">Neckline</label>
                <input
                  type="text"
                  value={editing.neckline}
                  onChange={(e) =>
                    setEditing({ ...editing, neckline: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
              <div>
                <label className="caption-5 block mb-1">Sleeves</label>
                <input
                  type="text"
                  value={editing.sleeveStyle}
                  onChange={(e) =>
                    setEditing({ ...editing, sleeveStyle: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
              <div>
                <label className="caption-5 block mb-1">Back detail</label>
                <input
                  type="text"
                  value={editing.backDetail}
                  onChange={(e) =>
                    setEditing({ ...editing, backDetail: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
              <div>
                <label className="caption-5 block mb-1">Fabric spec</label>
                <input
                  type="text"
                  value={editing.fabricNote}
                  onChange={(e) =>
                    setEditing({ ...editing, fabricNote: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="caption-5 block mb-1">Print palette</label>
                <input
                  type="text"
                  value={editing.printPalette}
                  onChange={(e) =>
                    setEditing({ ...editing, printPalette: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="caption-5 block mb-1">Short description</label>
                <textarea
                  rows={2}
                  value={editing.shortDescription}
                  onChange={(e) =>
                    setEditing({ ...editing, shortDescription: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="caption-5 block mb-1">Editorial note</label>
                <textarea
                  rows={2}
                  value={editing.editorialNote}
                  onChange={(e) =>
                    setEditing({ ...editing, editorialNote: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="caption-5 block mb-1">Fit guidance</label>
                <textarea
                  rows={2}
                  value={editing.fitGuidance}
                  onChange={(e) =>
                    setEditing({ ...editing, fitGuidance: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="caption-5 block mb-1">
                  Wash care lines (one per line)
                </label>
                <textarea
                  rows={3}
                  value={washCareText}
                  onChange={(e) => setWashCareText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8]"
                />
              </div>
            </div>

            {/* Variants & Stock */}
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
              <p className="caption-5 uppercase tracking-wider text-[#42050A] mb-2">
                Size Variants & Live Stock (XS–XXL)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {(editing.variants || []).map((v, idx) => (
                  <div
                    key={v.size}
                    className="p-2 rounded bg-[#FFFFFF] border border-[#E8E2D9] flex items-center gap-2"
                  >
                    <input
                      type="checkbox"
                      checked={v.isActive}
                      onChange={(e) =>
                        updateVariant(idx, { isActive: e.target.checked })
                      }
                      aria-label={`Enable ${v.size}`}
                    />
                    <span className="font-semibold w-8">{v.size}</span>
                    <input
                      type="text"
                      value={v.sku}
                      onChange={(e) => updateVariant(idx, { sku: e.target.value })}
                      className="flex-1 min-w-0 px-2 py-1 rounded border border-[#E8E2D9] font-mono text-[11px]"
                    />
                    <input
                      type="number"
                      min={0}
                      value={v.stockQty}
                      onChange={(e) =>
                        updateVariant(idx, { stockQty: Number(e.target.value) })
                      }
                      className="w-16 px-2 py-1 rounded border border-[#D4C8B8] text-right font-semibold"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Media Gallery + Smart WebP Compression Uploader */}
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="caption-5 uppercase tracking-wider text-[#42050A]">
                  Gallery Images
                </p>
                <CompressedImageUploader
                  folder="products"
                  maxWidth={1080}
                  label="Upload image"
                  onUploaded={addUploadedPhotoToGallery}
                />
              </div>

              {editing.gallery.length === 0 ? (
                <p className="text-xs text-[#5C554F] py-2">
                  Upload product images above, then set their view label, Primary/Hover selection, or order.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {editing.gallery.map((media, idx) => {
                    const isPrimary =
                      media.type === "image" && editing.primaryImage === media.src;
                    const isHover =
                      media.type === "image" && editing.hoverImage === media.src;
                    return (
                      <div
                        key={`${media.src}-${idx}`}
                        className="p-2.5 rounded-lg bg-[#FFFFFF] border border-[#E8E2D9] flex flex-wrap sm:flex-nowrap items-center gap-2.5 text-xs"
                      >
                        {media.type === "image" && media.src && (
                          <div className="relative w-10 h-14 rounded overflow-hidden shrink-0 bg-[#EFE6D8]">
                            <Image
                              src={media.src}
                              alt={media.alt || media.label}
                              fill
                              sizes="50px"
                              className="object-cover"
                            />
                          </div>
                        )}
                        <input
                          type="text"
                          value={media.label}
                          onChange={(e) => {
                            const next = [...editing.gallery];
                            next[idx] = { ...next[idx], label: e.target.value };
                            setEditing({ ...editing, gallery: next });
                          }}
                          placeholder="Name (e.g. Front view)"
                          aria-label="Image view name"
                          className="flex-1 min-w-[130px] px-2.5 py-1.5 rounded border border-[#E8E2D9] text-xs focus-ring"
                        />
                        <div className="flex items-center gap-1 shrink-0">
                          {media.type === "image" && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditing({ ...editing, primaryImage: media.src })
                                }
                                className={`px-2 py-1 rounded border text-[10px] font-medium transition-colors cursor-pointer ${
                                  isPrimary
                                    ? "bg-[#42050A] border-[#42050A] text-[#FAF7F2]"
                                    : "border-[#E8E2D9] text-[#141211] hover:bg-[#FAF7F2]"
                                }`}
                                title="Set as primary card photo"
                              >
                                Primary
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditing({ ...editing, hoverImage: media.src })
                                }
                                className={`px-2 py-1 rounded border text-[10px] font-medium transition-colors cursor-pointer ${
                                  isHover
                                    ? "bg-[#EFE6D8] border-[#42050A]/60 text-[#42050A]"
                                    : "border-[#E8E2D9] text-[#141211] hover:bg-[#FAF7F2]"
                                }`}
                                title="Set as hover photo"
                              >
                                Hover
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => moveGalleryItem(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move image up"
                            className="p-1.5 rounded border border-[#E8E2D9] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveGalleryItem(idx, 1)}
                            disabled={idx === editing.gallery.length - 1}
                            aria-label="Move image down"
                            className="p-1.5 rounded border border-[#E8E2D9] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowDown size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeGalleryItem(idx)}
                            aria-label="Delete image"
                            className="p-1.5 rounded border border-[#E8E2D9] text-[#8B1A22] hover:bg-[#FBECEC] cursor-pointer"
                          >
                            <Trash size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            </div>

            <div className="shrink-0 flex flex-wrap sm:flex-nowrap items-center gap-2.5 px-4 sm:px-7 py-3.5 bg-[#FAF7F2] border-t border-[#E6DDD1]">
              <button
                type="button"
                onClick={() => setShowPreview(true)}
                className="btn-secondary button-sm sm:button-md justify-center"
              >
                <Eye size={15} weight="regular" aria-hidden="true" />
                <span>Preview</span>
              </button>
              <button
                type="submit"
                disabled={busy}
                className="btn-main button-sm sm:button-md flex-1 justify-center"
              >
                {busy ? "Saving product..." : isNew ? "Create product" : "Save changes"}
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="btn-secondary button-sm sm:button-md"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Full Live Product Page Preview Modal */}
      {editing && showPreview && previewProduct && (
        <div
          className="fixed inset-0 z-[60] bg-[#FFFFFF] overflow-y-auto flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="Product page preview"
        >
          <div className="sticky top-0 z-50 bg-[#42050A] text-[#FAF7F2] px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-2 shadow-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <Eye size={16} weight="bold" className="text-[#DFBE8E] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wider uppercase text-[#DFBE8E]">
                  Live Product Page Preview
                </p>
                {!editing.primaryImage.trim() && editing.gallery.length === 0 && (
                  <p className="text-[11px] text-[#EFE6D8]/85 truncate">
                    Showing placeholder photo until you upload a primary image
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="btn-gold button-xs shrink-0"
            >
              <X size={13} weight="bold" />
              <span>Back to editor</span>
            </button>
          </div>

          <div className="flex-1 bg-[#FFFFFF]">
            <ProductDetailClient
              product={previewProduct}
              relatedProducts={products
                .filter((p) => p.slug !== previewProduct.slug)
                .slice(0, 4)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
