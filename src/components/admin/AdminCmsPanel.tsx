"use client";

import React, { useState } from "react";
import { Plus, Trash } from "@phosphor-icons/react";
import type {
  FaqItem,
  SizeGuideRow,
  StoreSettings,
} from "@/lib/types";
import { CompressedImageUploader } from "./CompressedImageUploader";

export function AdminCmsPanel({
  initialSettings,
  initialSizeGuide,
  initialFaqs,
  onReload,
}: {
  initialSettings: StoreSettings;
  initialSizeGuide: SizeGuideRow[];
  initialFaqs: FaqItem[];
  onReload: () => Promise<void>;
}) {
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [announcementsText, setAnnouncementsText] = useState(
    initialSettings.announcementItems.join("\n")
  );
  const [sizeRows, setSizeRows] = useState<SizeGuideRow[]>(initialSizeGuide);
  const [faqs, setFaqs] = useState<FaqItem[]>(initialFaqs);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback("");
    try {
      const res = await fetch("/api/admin/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            ...settings,
            announcementItems: announcementsText
              .split("\n")
              .map((l) => l.trim())
              .filter(Boolean),
          },
          sizeGuideRows: sizeRows,
          faqs,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback(data.error || "CMS update failed");
        return;
      }
      setFeedback("Storefront settings & CMS content updated cleanly.");
      await onReload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSaveAll} className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-editorial heading-4 text-[#141211]">
            Store Settings, Shipping, Hero & FAQs
          </h2>
          <p className="caption-5 text-[#5C554F]">
            Hero and editorial photos compress automatically on upload.
          </p>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="btn-main button-md w-full sm:w-auto justify-center"
        >
          {busy ? "Saving CMS..." : "Save all storefront settings"}
        </button>
      </div>

      {feedback && (
        <div className="p-3 rounded-lg bg-[#EBF6EE] border border-[#BCE0C5] text-xs font-medium text-[#1D5C31]">
          {feedback}
        </div>
      )}

      {/* Store Settings */}
      <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs sm:text-sm">
        <div>
          <label className="caption-5 block mb-1">Brand name</label>
          <input
            type="text"
            value={settings.brandName}
            onChange={(e) =>
              setSettings({ ...settings, brandName: e.target.value })
            }
            className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
          />
        </div>
        <div>
          <label className="caption-5 block mb-1">Contact email</label>
          <input
            type="email"
            value={settings.contactEmail}
            onChange={(e) =>
              setSettings({ ...settings, contactEmail: e.target.value })
            }
            className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
          />
        </div>
        <div>
          <label className="caption-5 block mb-1">Instagram URL</label>
          <input
            type="url"
            value={settings.instagramUrl}
            onChange={(e) =>
              setSettings({ ...settings, instagramUrl: e.target.value })
            }
            className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
          />
        </div>
        <div>
          <label className="caption-5 block mb-1">Flat shipping fee (₹)</label>
          <input
            type="number"
            min={0}
            value={settings.shippingFeeInr}
            onChange={(e) =>
              setSettings({
                ...settings,
                shippingFeeInr: Number(e.target.value),
              })
            }
            className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
          />
        </div>
        <div>
          <label className="caption-5 block mb-1">
            Free shipping threshold (₹)
          </label>
          <input
            type="number"
            min={0}
            value={settings.freeShippingThresholdInr}
            onChange={(e) =>
              setSettings({
                ...settings,
                freeShippingThresholdInr: Number(e.target.value),
              })
            }
            className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
          />
        </div>
        <div>
          <label className="caption-5 block mb-1">GST % (inclusive)</label>
          <input
            type="number"
            step="0.5"
            min={0}
            value={settings.gstPercent}
            onChange={(e) =>
              setSettings({ ...settings, gstPercent: Number(e.target.value) })
            }
            className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
          />
        </div>
        <div>
          <label className="caption-5 block mb-1">Shipping timeline</label>
          <input
            type="text"
            value={settings.shippingTimeline}
            onChange={(e) =>
              setSettings({ ...settings, shippingTimeline: e.target.value })
            }
            className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
          />
        </div>
        <div>
          <label className="caption-5 block mb-1">Return / exchange window</label>
          <input
            type="text"
            value={settings.returnWindow}
            onChange={(e) =>
              setSettings({ ...settings, returnWindow: e.target.value })
            }
            className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
          />
        </div>
        <div>
          <label className="caption-5 block mb-1">Tagline</label>
          <input
            type="text"
            value={settings.tagline}
            onChange={(e) =>
              setSettings({ ...settings, tagline: e.target.value })
            }
            className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E6DDD1]">
          <div className="flex flex-col gap-2">
            <label className="caption-5">Desktop Hero Image URL (2160px max)</label>
            <input
              type="text"
              value={settings.heroDesktopUrl}
              onChange={(e) =>
                setSettings({ ...settings, heroDesktopUrl: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-xs font-mono"
            />
            <CompressedImageUploader
              folder="hero"
              maxWidth={2160}
              label="Upload desktop hero banner"
              onUploaded={(url) =>
                setSettings((prev) => ({ ...prev, heroDesktopUrl: url }))
              }
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="caption-5">Mobile Hero Image URL (1080px max)</label>
            <input
              type="text"
              value={settings.heroMobileUrl}
              onChange={(e) =>
                setSettings({ ...settings, heroMobileUrl: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-xs font-mono"
            />
            <CompressedImageUploader
              folder="hero"
              maxWidth={1080}
              label="Upload mobile hero banner"
              onUploaded={(url) =>
                setSettings((prev) => ({ ...prev, heroMobileUrl: url }))
              }
            />
          </div>
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <label className="caption-5 block mb-1">
            Announcement strip phrases (one per line)
          </label>
          <textarea
            rows={3}
            value={announcementsText}
            onChange={(e) => setAnnouncementsText(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-xs"
          />
        </div>
      </div>

      {/* Size Chart & FAQs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1] flex flex-col gap-3">
          <h3 className="font-editorial heading-5 text-[#141211]">
            Kurti Size Chart (XS–XXL)
          </h3>
          {sizeRows.map((row, idx) => (
            <div key={row.size} className="grid grid-cols-[44px_1fr_1fr_1fr] gap-1.5 sm:gap-2 text-xs items-center">
              <span className="font-semibold text-[#42050A]">{row.size}</span>
              <input
                type="text"
                value={row.chest}
                onChange={(e) => {
                  const next = [...sizeRows];
                  next[idx] = { ...next[idx], chest: e.target.value };
                  setSizeRows(next);
                }}
                placeholder="Chest"
                className="w-full min-w-0 px-2 py-1.5 rounded border border-[#D4C8B8]"
              />
              <input
                type="text"
                value={row.waist}
                onChange={(e) => {
                  const next = [...sizeRows];
                  next[idx] = { ...next[idx], waist: e.target.value };
                  setSizeRows(next);
                }}
                placeholder="Waist"
                className="w-full min-w-0 px-2 py-1.5 rounded border border-[#D4C8B8]"
              />
              <input
                type="text"
                value={row.length}
                onChange={(e) => {
                  const next = [...sizeRows];
                  next[idx] = { ...next[idx], length: e.target.value };
                  setSizeRows(next);
                }}
                placeholder="Length"
                className="w-full min-w-0 px-2 py-1.5 rounded border border-[#D4C8B8]"
              />
            </div>
          ))}
        </div>

        <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1] flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial heading-5 text-[#141211]">FAQs</h3>
            <button
              type="button"
              onClick={() =>
                setFaqs([...faqs, { question: "", answer: "", isActive: true }])
              }
              className="btn-secondary button-xs"
            >
              <Plus size={13} />
              <span>Add FAQ</span>
            </button>
          </div>
          <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-1.5 text-xs"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...faqs];
                      next[idx] = { ...next[idx], question: e.target.value };
                      setFaqs(next);
                    }}
                    placeholder="Question"
                    className="flex-1 px-2 py-1 rounded border border-[#D4C8B8] bg-[#FFFFFF]"
                  />
                  <button
                    type="button"
                    onClick={() => setFaqs(faqs.filter((_, i) => i !== idx))}
                    className="p-1 text-[#8B1A22] cursor-pointer"
                  >
                    <Trash size={14} />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={faq.answer}
                  onChange={(e) => {
                    const next = [...faqs];
                    next[idx] = { ...next[idx], answer: e.target.value };
                    setFaqs(next);
                  }}
                  placeholder="Answer"
                  className="px-2 py-1 rounded border border-[#D4C8B8] bg-[#FFFFFF]"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

    </form>
  );
}
