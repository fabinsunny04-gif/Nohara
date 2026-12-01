"use client";

import React, { useState } from "react";
import {
  ArrowsClockwise,
  CurrencyInr,
  MagnifyingGlass,
  X,
} from "@phosphor-icons/react";
import {
  formatInr,
  type FulfillmentStatus,
  type OrderRecord,
  type PaymentStatus,
  type ShippingAddress,
} from "@/lib/types";

const FULFILLMENT_OPTIONS: FulfillmentStatus[] = [
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

const PAYMENT_OPTIONS: PaymentStatus[] = [
  "pending",
  "paid",
  "failed",
  "refunded",
  "partially_refunded",
];

const COURIER_PRESETS = ["Delhivery", "BlueDart", "DTDC", "Shiprocket", "India Post"];

export function AdminOrdersPanel({
  orders,
  selectedOrder,
  onSelectOrder,
  onOrderUpdated,
}: {
  orders: OrderRecord[];
  selectedOrder: OrderRecord | null;
  onSelectOrder: (order: OrderRecord | null) => void;
  onOrderUpdated: (updated: OrderRecord) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");

  // Edit drawer state
  const [draftStatus, setDraftStatus] = useState<FulfillmentStatus>("pending");
  const [draftPaymentStatus, setDraftPaymentStatus] =
    useState<PaymentStatus>("pending");
  const [draftCourier, setDraftCourier] = useState("");
  const [draftTracking, setDraftTracking] = useState("");
  const [draftTrackingUrl, setDraftTrackingUrl] = useState("");
  const [draftNotes, setDraftNotes] = useState("");
  const [draftAddress, setDraftAddress] = useState<ShippingAddress | null>(null);

  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  const openEditor = (order: OrderRecord) => {
    onSelectOrder(order);
    setDraftStatus(order.fulfillmentStatus);
    setDraftPaymentStatus(order.paymentStatus);
    setDraftCourier(order.shippingCourier || "");
    setDraftTracking(order.trackingNumber || "");
    setDraftTrackingUrl(order.trackingUrl || "");
    setDraftNotes(order.adminNotes || "");
    setDraftAddress({ ...order.shippingAddress });
    setRefundAmount(String(order.totalInr));
    setRefundReason("");
    setFeedback("");
  };

  const filtered = orders.filter((o) => {
    if (statusFilter !== "all" && o.fulfillmentStatus !== statusFilter) return false;
    if (paymentFilter !== "all" && o.paymentStatus !== paymentFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        (o.trackingNumber || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setBusy(true);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fulfillmentStatus: draftStatus,
          paymentStatus: draftPaymentStatus,
          shippingCourier: draftCourier,
          trackingNumber: draftTracking,
          trackingUrl: draftTrackingUrl,
          adminNotes: draftNotes,
          shippingAddress: draftAddress || undefined,
        }),
      });
      const data = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok || !data.order) {
        setFeedback(data.error || "Update failed");
        return;
      }
      onOrderUpdated(data.order);
      onSelectOrder(data.order);
      setFeedback("Order changes saved cleanly.");
    } finally {
      setBusy(false);
    }
  };

  const handleCashfreeSync = async () => {
    if (!selectedOrder) return;
    setBusy(true);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}/sync`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        order?: OrderRecord;
        cfStatus?: string;
        error?: string;
      };
      if (!res.ok || !data.order) {
        setFeedback(data.error || "Cashfree sync failed");
        return;
      }
      onOrderUpdated(data.order);
      openEditor(data.order);
      setFeedback(`Synced from Cashfree (Status: ${data.cfStatus})`);
    } finally {
      setBusy(false);
    }
  };

  const handleRefund = async () => {
    if (!selectedOrder) return;
    if (!confirm(`Issue Cashfree refund of ₹${refundAmount} for ${selectedOrder.orderNumber}?`)) {
      return;
    }
    setBusy(true);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountInr: Number(refundAmount),
          reason: refundReason || "Admin refund",
        }),
      });
      const data = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok || !data.order) {
        setFeedback(data.error || "Refund failed");
        return;
      }
      onOrderUpdated(data.order);
      openEditor(data.order);
      setFeedback("Cashfree refund initiated.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="p-3.5 sm:p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col sm:flex-row gap-2.5 sm:gap-3 sm:items-center sm:justify-between">
        <div className="relative flex-1 min-w-0">
          <MagnifyingGlass
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#827A73]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, phone, AWB tracking..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-base sm:text-sm"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-xs"
          >
            <option value="all">All Fulfillment</option>
            {FULFILLMENT_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-xs"
          >
            <option value="all">All Payments</option>
            {PAYMENT_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-xl sm:rounded-2xl border border-[#E6DDD1] bg-[#FFFFFF] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5C554F]">
            No orders match current filters.
          </div>
        ) : (
          <>
            {/* Mobile order cards */}
            <div className="md:hidden flex flex-col divide-y divide-[#F3ECE1]">
              {filtered.map((o) => (
                <div key={o.id} className="p-3.5 flex flex-col gap-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-numeric font-semibold text-sm text-[#141211]">
                        {o.orderNumber}
                      </p>
                      <p className="text-[11px] text-[#5C554F] truncate">
                        {o.customerName} · {o.customerPhone} · {o.shippingAddress.city}
                      </p>
                    </div>
                    <span className="font-numeric font-semibold text-sm text-[#42050A] shrink-0">
                      {formatInr(o.totalInr)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E6DDD1] text-[10px] capitalize">
                        Pay: {o.paymentStatus}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E6DDD1] text-[10px] capitalize font-medium text-[#42050A]">
                        {o.fulfillmentStatus}
                      </span>
                      <span className="text-[11px] text-[#827A73] font-numeric">
                        {(o.items || []).reduce((s, it) => s + it.quantity, 0)} pcs
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditor(o)}
                      className="btn-secondary button-xs"
                    >
                      Edit / Update
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#FAF7F2] border-b border-[#E6DDD1] text-[11px] uppercase tracking-wider text-[#42050A]">
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Items</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Fulfillment</th>
                    <th className="py-3 px-4">Tracking</th>
                    <th className="py-3 px-4 text-right">Edit</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((o) => (
                    <tr
                      key={o.id}
                      className="border-b border-[#F3ECE1] hover:bg-[#FAF7F2]/60"
                    >
                      <td className="py-3 px-4">
                        <p className="font-numeric font-semibold text-[#141211]">
                          {o.orderNumber}
                        </p>
                        <p className="text-[11px] text-[#827A73]">
                          {new Date(o.createdAt).toLocaleString("en-IN", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#141211]">{o.customerName}</p>
                        <p className="text-[11px] text-[#5C554F]">
                          {o.customerPhone} · {o.shippingAddress.city}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs font-numeric text-[#5C554F]">
                        {(o.items || []).reduce((s, it) => s + it.quantity, 0)} pcs
                      </td>
                      <td className="py-3 px-4 font-numeric font-semibold text-[#141211]">
                        {formatInr(o.totalInr)}
                        {o.couponCode && (
                          <span className="block text-[10px] text-[#42050A]">
                            {o.couponCode}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 capitalize">{o.paymentStatus}</td>
                      <td className="py-3 px-4 capitalize font-medium text-[#42050A]">
                        {o.fulfillmentStatus}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-[#5C554F]">
                        {o.trackingNumber || "—"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEditor(o)}
                          className="btn-secondary button-xs"
                        >
                          Edit / Update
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

      {/* Edit & Update Modal Drawer */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#141211]/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl h-dvh bg-[#FFFFFF] overflow-y-auto p-4 sm:p-7 flex flex-col gap-5 sm:gap-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E6DDD1]">
              <div>
                <span className="caption-5 uppercase tracking-[0.16em] text-[#42050A]">
                  MANAGE ORDER & TRANSACTIONS
                </span>
                <h2 className="font-numeric text-xl sm:text-2xl font-semibold tracking-tight text-[#141211] mt-1">
                  {selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-[#5C554F] mt-0.5">
                  Cashfree Order: {selectedOrder.cashfreeOrderId || "—"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectOrder(null)}
                className="p-2 rounded border border-[#E6DDD1] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {feedback && (
              <div className="p-3 rounded-lg bg-[#FAF7F2] border border-[#42050A]/30 text-xs font-medium text-[#42050A]">
                {feedback}
              </div>
            )}

            <form onSubmit={handleSaveOrder} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="caption-5 block mb-1">Fulfillment status</label>
                  <select
                    value={draftStatus}
                    onChange={(e) =>
                      setDraftStatus(e.target.value as FulfillmentStatus)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] text-sm capitalize"
                  >
                    {FULFILLMENT_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="caption-5 block mb-1">Payment status</label>
                  <select
                    value={draftPaymentStatus}
                    onChange={(e) =>
                      setDraftPaymentStatus(e.target.value as PaymentStatus)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] text-sm capitalize"
                  >
                    {PAYMENT_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="caption-5 block mb-1">Courier</label>
                  <input
                    list="courier-presets"
                    value={draftCourier}
                    onChange={(e) => setDraftCourier(e.target.value)}
                    placeholder="Delhivery"
                    className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] text-sm"
                  />
                  <datalist id="courier-presets">
                    {COURIER_PRESETS.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="caption-5 block mb-1">Tracking AWB #</label>
                  <input
                    type="text"
                    value={draftTracking}
                    onChange={(e) => setDraftTracking(e.target.value)}
                    placeholder="AWB123456"
                    className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="caption-5 block mb-1">Tracking URL</label>
                  <input
                    type="url"
                    value={draftTrackingUrl}
                    onChange={(e) => setDraftTrackingUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] text-sm"
                  />
                </div>
              </div>

              {draftAddress && (
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-3">
                  <p className="caption-5 uppercase tracking-wider text-[#42050A]">
                    Edit Customer / Shipping Address
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <input
                      type="text"
                      value={draftAddress.fullName}
                      onChange={(e) =>
                        setDraftAddress({ ...draftAddress, fullName: e.target.value })
                      }
                      placeholder="Full name"
                      className="px-3 py-2 rounded border border-[#D4C8B8] bg-[#FFFFFF]"
                    />
                    <input
                      type="text"
                      value={draftAddress.phone}
                      onChange={(e) =>
                        setDraftAddress({ ...draftAddress, phone: e.target.value })
                      }
                      placeholder="Phone"
                      className="px-3 py-2 rounded border border-[#D4C8B8] bg-[#FFFFFF]"
                    />
                    <input
                      type="text"
                      value={draftAddress.line1}
                      onChange={(e) =>
                        setDraftAddress({ ...draftAddress, line1: e.target.value })
                      }
                      placeholder="Address line 1"
                      className="sm:col-span-2 px-3 py-2 rounded border border-[#D4C8B8] bg-[#FFFFFF]"
                    />
                    <input
                      type="text"
                      value={draftAddress.city}
                      onChange={(e) =>
                        setDraftAddress({ ...draftAddress, city: e.target.value })
                      }
                      placeholder="City"
                      className="px-3 py-2 rounded border border-[#D4C8B8] bg-[#FFFFFF]"
                    />
                    <input
                      type="text"
                      value={draftAddress.pincode}
                      onChange={(e) =>
                        setDraftAddress({ ...draftAddress, pincode: e.target.value })
                      }
                      placeholder="Pincode"
                      className="px-3 py-2 rounded border border-[#D4C8B8] bg-[#FFFFFF]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="caption-5 block mb-1">Admin internal notes</label>
                <textarea
                  rows={2}
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] text-sm"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-main button-sm w-full sm:w-auto justify-center"
                >
                  {busy ? "Saving..." : "Save order changes"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCashfreeSync}
                  className="btn-secondary button-sm w-full sm:w-auto justify-center"
                >
                  <ArrowsClockwise size={14} />
                  <span>Sync Cashfree status</span>
                </button>
              </div>
            </form>

            {/* Items */}
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
              <p className="caption-5 uppercase tracking-wider text-[#42050A] mb-2">
                Order Items
              </p>
              <ul className="flex flex-col gap-1.5 text-xs">
                {(selectedOrder.items || []).map((it, idx) => (
                  <li key={it.id || idx} className="flex justify-between gap-2">
                    <span>
                      {it.productName} ({it.size}) × {it.quantity}
                    </span>
                    <strong className="font-numeric shrink-0">{formatInr(it.lineTotalInr)}</strong>
                  </li>
                ))}
              </ul>
            </div>

            {/* Cashfree Refund Box */}
            {selectedOrder.paymentStatus === "paid" && (
              <div className="p-4 rounded-xl bg-[#FBECEC]/60 border border-[#E8BFC2] flex flex-col gap-2.5">
                <p className="caption-5 uppercase tracking-wider text-[#8B1A22]">
                  Issue Cashfree Refund
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="number"
                    min={1}
                    max={selectedOrder.totalInr}
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(e.target.value)}
                    placeholder="Amount INR"
                    className="w-full sm:w-32 px-3 py-2 sm:py-1.5 rounded border border-[#D4C8B8] bg-[#FFFFFF] text-base sm:text-xs"
                  />
                  <input
                    type="text"
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    placeholder="Refund reason (e.g. Size unavailable)"
                    className="flex-1 min-w-0 px-3 py-2 sm:py-1.5 rounded border border-[#D4C8B8] bg-[#FFFFFF] text-base sm:text-xs"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleRefund}
                    className="px-3 py-2 sm:py-1.5 rounded bg-[#8B1A22] text-[#FFFFFF] text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
                  >
                    <CurrencyInr size={13} />
                    <span>Refund via Cashfree</span>
                  </button>
                </div>
              </div>
            )}

            {/* Transactions & Events */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E6DDD1]">
                <p className="font-semibold text-[#141211] mb-2">
                  Payment Transactions
                </p>
                {(selectedOrder.transactions || []).length === 0 ? (
                  <p className="text-[#827A73]">No transactions logged yet.</p>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {(selectedOrder.transactions || []).map((tx) => (
                      <li key={tx.id} className="border-b border-[#E8E2D9] pb-1">
                        <span className="font-semibold">{tx.status}</span> ·{" "}
                        {formatInr(tx.amountInr)} ({tx.paymentMethod || tx.gateway})
                        <span className="block text-[10px] font-mono text-[#5C554F]">
                          {tx.cfPaymentId || tx.cashfreeOrderId}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E6DDD1]">
                <p className="font-semibold text-[#141211] mb-2">Audit Log</p>
                {(selectedOrder.events || []).length === 0 ? (
                  <p className="text-[#827A73]">No events yet.</p>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {(selectedOrder.events || []).map((ev) => (
                      <li key={ev.id} className="border-b border-[#E8E2D9] pb-1">
                        <p>{ev.summary}</p>
                        <span className="text-[10px] text-[#827A73]">
                          {new Date(ev.createdAt).toLocaleString("en-IN")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
