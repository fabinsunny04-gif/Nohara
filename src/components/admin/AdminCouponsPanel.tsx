"use client";

import React, { useState } from "react";
import { Plus, Trash } from "@phosphor-icons/react";
import { formatInr, type CouponRecord } from "@/lib/types";

export function AdminCouponsPanel({
  coupons,
  onReload,
}: {
  coupons: CouponRecord[];
  onReload: () => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrderInr, setMinOrderInr] = useState("999");
  const [maxDiscountInr, setMaxDiscountInr] = useState("300");
  const [usageLimit, setUsageLimit] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback("");
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          description,
          discountType,
          discountValue: Number(discountValue),
          minOrderInr: Number(minOrderInr || 0),
          maxDiscountInr: maxDiscountInr ? Number(maxDiscountInr) : null,
          usageLimit: usageLimit ? Number(usageLimit) : null,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback(data.error || "Could not create coupon");
        return;
      }
      setCode("");
      setDescription("");
      setFeedback("Coupon created.");
      await onReload();
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (c: CouponRecord) => {
    await fetch(`/api/admin/coupons/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    await onReload();
  };

  const handleDelete = async (c: CouponRecord) => {
    if (!confirm(`Delete coupon ${c.code}?`)) return;
    await fetch(`/api/admin/coupons/${c.id}`, { method: "DELETE" });
    await onReload();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleCreate}
        className="lg:col-span-5 p-4 sm:p-5 rounded-xl sm:rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-3.5 text-sm"
      >
        <h2 className="font-editorial heading-5 text-[#141211]">
          Create Discount Coupon
        </h2>

        <div>
          <label className="caption-5 block mb-1">Coupon code *</label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="FESTIVE15"
            className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] uppercase font-mono"
          />
        </div>

        <div>
          <label className="caption-5 block mb-1">Customer-facing note</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="15% off Festive Drop"
            className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="caption-5 block mb-1">Discount type</label>
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as "percent" | "fixed")
              }
              className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
            >
              <option value="percent">Percentage (%)</option>
              <option value="fixed">Fixed INR (₹)</option>
            </select>
          </div>
          <div>
            <label className="caption-5 block mb-1">
              {discountType === "percent" ? "Percent (%)" : "Amount (₹)"}
            </label>
            <input
              type="number"
              required
              min={1}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="caption-5 block mb-1">Min Order (₹)</label>
            <input
              type="number"
              min={0}
              value={minOrderInr}
              onChange={(e) => setMinOrderInr(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="caption-5 block mb-1">Max Cap (₹ optional)</label>
            <input
              type="number"
              min={0}
              value={maxDiscountInr}
              onChange={(e) => setMaxDiscountInr(e.target.value)}
              placeholder="None"
              className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="caption-5 block mb-1">Usage limit (optional)</label>
            <input
              type="number"
              min={1}
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="Unlimited"
              className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="caption-5 block mb-1">Expires on (optional)</label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF]"
            />
          </div>
        </div>

        {feedback && <p className="text-xs text-[#42050A]">{feedback}</p>}

        <button
          type="submit"
          disabled={busy}
          className="btn-main button-md justify-center"
        >
          <Plus size={15} weight="bold" />
          <span>{busy ? "Creating..." : "Create coupon"}</span>
        </button>
      </form>

      <div className="lg:col-span-7 rounded-xl sm:rounded-2xl border border-[#E6DDD1] bg-[#FFFFFF] overflow-hidden">
        {coupons.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5C554F]">
            No coupons configured yet.
          </div>
        ) : (
          <>
            {/* Mobile coupon cards */}
            <div className="md:hidden flex flex-col divide-y divide-[#F3ECE1]">
              {coupons.map((c) => (
                <div key={c.id} className="p-4 flex flex-col gap-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-sm text-[#42050A]">
                        {c.code}
                      </span>
                      {c.description && (
                        <p className="text-[11px] text-[#5C554F] mt-0.5">{c.description}</p>
                      )}
                    </div>
                    <span className="font-numeric font-semibold text-sm text-[#141211] shrink-0">
                      {c.discountType === "percent"
                        ? `${c.discountValue}% off`
                        : formatInr(c.discountValue)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5C554F]">
                      <span className="font-numeric">Min {formatInr(c.minOrderInr)}</span>
                      {c.maxDiscountInr && (
                        <span className="font-numeric">· Cap {formatInr(c.maxDiscountInr)}</span>
                      )}
                      <span className="font-numeric">
                        · Used {c.usedCount}
                        {c.usageLimit ? `/${c.usageLimit}` : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleActive(c)}
                        className={`px-2 py-0.5 rounded-full text-[11px] border cursor-pointer ${
                          c.isActive
                            ? "bg-[#EBF6EE] text-[#1D5C31] border-[#BCE0C5]"
                            : "bg-[#FBECEC] text-[#8B1A22] border-[#E8BFC2]"
                        }`}
                      >
                        {c.isActive ? "Active" : "Paused"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        aria-label={`Delete ${c.code}`}
                        className="p-1.5 rounded border border-[#E6DDD1] text-[#8B1A22] hover:bg-[#FBECEC] cursor-pointer"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#FAF7F2] border-b border-[#E6DDD1] text-[11px] uppercase tracking-wider text-[#42050A]">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Discount</th>
                    <th className="py-3 px-4">Rules</th>
                    <th className="py-3 px-4">Used</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((c) => (
                    <tr key={c.id} className="border-b border-[#F3ECE1]">
                      <td className="py-3 px-4">
                        <span className="font-mono font-semibold text-[#42050A]">
                          {c.code}
                        </span>
                        {c.description && (
                          <p className="text-[11px] text-[#5C554F]">{c.description}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 font-numeric font-medium">
                        {c.discountType === "percent"
                          ? `${c.discountValue}%`
                          : formatInr(c.discountValue)}
                        {c.maxDiscountInr && (
                          <span className="block text-[10px] text-[#827A73]">
                            up to {formatInr(c.maxDiscountInr)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs font-numeric text-[#5C554F]">
                        Min {formatInr(c.minOrderInr)}
                        {c.expiresAt && (
                          <span className="block text-[10px]">
                            Exp {new Date(c.expiresAt).toLocaleDateString("en-IN")}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-numeric">
                        {c.usedCount}
                        {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => toggleActive(c)}
                          className={`px-2 py-0.5 rounded-full text-[11px] border cursor-pointer ${
                            c.isActive
                              ? "bg-[#EBF6EE] text-[#1D5C31] border-[#BCE0C5]"
                              : "bg-[#FBECEC] text-[#8B1A22] border-[#E8BFC2]"
                          }`}
                        >
                          {c.isActive ? "Active" : "Paused"}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          aria-label={`Delete ${c.code}`}
                          className="p-1.5 rounded border border-[#E6DDD1] text-[#8B1A22] hover:bg-[#FBECEC] cursor-pointer"
                        >
                          <Trash size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
