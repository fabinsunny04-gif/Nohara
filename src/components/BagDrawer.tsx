"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  X,
  Plus,
  Minus,
  Trash,
  ShoppingBagOpen,
  ArrowRight,
  Tag,
} from "@phosphor-icons/react";
import { useBag } from "@/context/BagContext";
import { useStore } from "@/context/StoreContext";
import { formatInr } from "@/lib/types";
import { usePresenceTransition } from "@/lib/motion";

export function BagDrawer() {
  const {
    items,
    isOpen,
    closeBag,
    updateQuantity,
    removeItem,
    clearBag,
    totalCount,
    subtotalInr,
    discountInr,
    shippingInr,
    totalInr,
    couponCode,
    couponMessage,
    couponBusy,
    applyCoupon,
    removeCoupon,
  } = useBag();
  const { settings } = useStore();
  const { mounted, visible, prefersReducedMotion } = usePresenceTransition(isOpen, 500);

  const [promoInput, setPromoInput] = useState("");
  const [promoFeedback, setPromoFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeBag();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeBag]);

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    const res = await applyCoupon(promoInput);
    setPromoFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setPromoInput("");
  };

  const remainingForFreeShipping = Math.max(
    0,
    settings.freeShippingThresholdInr - Math.max(0, subtotalInr - discountInr)
  );

  if (!mounted) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div
        onClick={closeBag}
        className={`fixed inset-0 bg-[#141211]/45 backdrop-blur-sm transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        className={`relative z-10 w-full max-w-md h-dvh bg-[#FFFFFF] flex flex-col justify-between p-4 sm:p-6 overflow-hidden transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible
            ? "opacity-100 translate-x-0"
            : prefersReducedMotion
              ? "opacity-0 translate-x-0"
              : "opacity-100 translate-x-full"
        }`}
      >
            <div>
              <div className="flex items-center justify-between gap-4 pb-4">
                <div>
                  <h2 className="font-editorial heading-5 text-[#141211]">
                    Your bag
                  </h2>
                  <p className="caption-5 text-[#5C554F] mt-1">
                    {totalCount === 0
                      ? "No pieces selected"
                      : `${totalCount} ${totalCount === 1 ? "piece" : "pieces"} selected`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeBag}
                  aria-label="Close shopping bag"
                  className="w-10 h-10 rounded-sm border border-[#E8E2D9] bg-[#FFFFFF] text-[#141211] inline-flex items-center justify-center hover:bg-[#FAF8F5] active:scale-[0.98] focus-ring cursor-pointer"
                >
                  <X size={18} weight="regular" aria-hidden="true" />
                </button>
              </div>
              <div className="h-px w-full bg-[#E8E2D9]" aria-hidden="true" />

              {items.length > 0 && (
                <div className="mt-3 px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E6DDD1] text-xs text-[#42050A]">
                  {remainingForFreeShipping === 0
                    ? "You unlocked FREE domestic shipping across India."
                    : `Add ${formatInr(remainingForFreeShipping)} more for free domestic shipping.`}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto py-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-[#FAF8F5]">
                  <ShoppingBagOpen
                    size={28}
                    weight="regular"
                    className="text-[#42050A] mb-3"
                    aria-hidden="true"
                  />
                  <h3 className="font-editorial title-1 text-[#141211]">
                    Your bag is empty
                  </h3>
                  <p className="body-6 text-[#5C554F] mt-2 max-w-[260px]">
                    Browse our short kurtis, check corset back fit notes, and save pieces in your size.
                  </p>
                  <Link
                    href="/collection"
                    onClick={closeBag}
                    className="btn-main button-sm mt-6"
                  >
                    <span>Explore collection</span>
                    <ArrowRight size={14} weight="regular" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <ul className="flex flex-col gap-3">
                  {items.map((item) => (
                    <li
                      key={`${item.slug}-${item.size}`}
                      className="p-3 bg-[#FAF8F5] border border-[#E8E2D9] flex gap-3 items-center rounded-lg"
                    >
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={closeBag}
                        className="relative w-20 h-24 rounded overflow-hidden shrink-0 bg-[#F4F0EA] focus-ring"
                      >
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </Link>
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={closeBag}
                          className="title-4 text-[#141211] hover:text-[#42050A] block truncate focus-ring"
                        >
                          {item.name}
                        </Link>
                        <p className="caption-5 text-[#5C554F] mt-0.5">
                          Size {item.size} · {item.priceLabel} each
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-2.5">
                          <div className="inline-flex items-center border border-[#E8E2D9] bg-[#FFFFFF] rounded-sm">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.slug, item.size, -1)}
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="w-7 h-7 text-[#141211] inline-flex items-center justify-center hover:bg-[#FAF8F5] focus-ring cursor-pointer"
                            >
                              <Minus size={12} weight="bold" aria-hidden="true" />
                            </button>
                            <span className="px-2 caption-3 text-[#141211]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.slug, item.size, 1)}
                              aria-label={`Increase quantity of ${item.name}`}
                              className="w-7 h-7 text-[#141211] inline-flex items-center justify-center hover:bg-[#FAF8F5] focus-ring cursor-pointer"
                            >
                              <Plus size={12} weight="bold" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-[#141211]">
                              {formatInr((item.priceInr ?? 1499) * item.quantity)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeItem(item.slug, item.size)}
                              aria-label={`Remove ${item.name} size ${item.size}`}
                              className="p-1.5 text-[#5C554F] hover:text-[#42050A] transition-colors duration-300 focus-ring cursor-pointer"
                            >
                              <Trash size={15} weight="regular" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="pt-3 border-t border-[#E8E2D9]">
                {/* Coupon form */}
                {couponCode ? (
                  <div className="mb-3 px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#42050A]/30 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Tag size={14} weight="fill" className="text-[#42050A] shrink-0" />
                      <div className="truncate">
                        <span className="text-xs font-semibold text-[#42050A]">
                          {couponCode}
                        </span>
                        <span className="text-[11px] text-[#5C554F] ml-1.5">
                          ({couponMessage || `-${formatInr(discountInr)}`})
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        removeCoupon();
                        setPromoFeedback(null);
                      }}
                      className="text-xs text-[#42050A] underline shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyPromo} className="mb-3 flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="Promo code (e.g. NOHARA10)"
                      className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-[#D4C8B8] text-xs uppercase placeholder:normal-case focus-ring"
                    />
                    <button
                      type="submit"
                      disabled={couponBusy}
                      className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#42050A]/40 text-xs font-medium text-[#42050A] hover:bg-[#42050A] hover:text-[#FAF7F2] transition-colors cursor-pointer"
                    >
                      {couponBusy ? "..." : "Apply"}
                    </button>
                  </form>
                )}

                {promoFeedback && !promoFeedback.ok && (
                  <p className="text-[11px] text-[#8B1A22] mb-2">
                    {promoFeedback.text}
                  </p>
                )}

                <div className="flex flex-col gap-1.5 text-xs text-[#5C554F]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="text-[#141211] font-medium">
                      {formatInr(subtotalInr)}
                    </span>
                  </div>
                  {discountInr > 0 && (
                    <div className="flex justify-between text-[#42050A] font-medium">
                      <span>Coupon discount</span>
                      <span>-{formatInr(discountInr)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>
                      {shippingInr === 0 ? "Free" : formatInr(shippingInr)}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline pt-1 border-t border-[#E8E2D9] mt-1">
                    <span className="text-sm font-medium text-[#141211]">Total</span>
                    <span className="title-3 text-[#141211]">
                      {formatInr(totalInr)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3">
                  <Link
                    href="/checkout"
                    onClick={closeBag}
                    className="btn-main button-sm flex-1 justify-center"
                  >
                    <span>Proceed to checkout</span>
                    <ArrowRight size={14} weight="regular" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={clearBag}
                    className="btn-secondary button-sm"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
      </aside>
    </div>
  );
}
