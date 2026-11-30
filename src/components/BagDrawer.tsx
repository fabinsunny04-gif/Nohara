"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X, Plus, Minus, Trash, ShoppingBagOpen, ArrowRight } from "@phosphor-icons/react";
import { useBag } from "@/context/BagContext";

export function BagDrawer() {
  const { items, isOpen, closeBag, updateQuantity, removeItem, clearBag, totalCount } =
    useBag();
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeBag();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeBag]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping bag"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={closeBag}
            className="fixed inset-0 bg-[#141211]/45 backdrop-blur-sm"
          />

          <motion.aside
            initial={shouldReduceMotion ? { opacity: 0 } : { x: "100%" }}
            animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md h-dvh bg-[#FFFFFF] flex flex-col justify-between p-4 sm:p-6 overflow-hidden"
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
            </div>

            <div className="flex-1 overflow-y-auto py-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-[#FAF8F5]">
                  <ShoppingBagOpen size={28} weight="regular" className="text-[#42050A] mb-3" aria-hidden="true" />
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
                <ul className="flex flex-col gap-4">
                  {items.map((item) => (
                    <li
                      key={`${item.slug}-${item.size}`}
                      className="p-3 bg-[#FAF8F5] border border-[#E8E2D9] flex gap-3 items-center"
                    >
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={closeBag}
                        className="relative w-20 h-24 overflow-hidden shrink-0 bg-[#F4F0EA] focus-ring"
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
                        <p className="caption-5 text-[#5C554F] mt-1">
                          Size {item.size} · {item.priceLabel}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-3">
                          <div className="inline-flex items-center border border-[#E8E2D9] bg-[#FFFFFF]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.slug, item.size, -1)}
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="w-8 h-8 text-[#141211] inline-flex items-center justify-center hover:bg-[#FAF8F5] focus-ring cursor-pointer"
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
                              className="w-8 h-8 text-[#141211] inline-flex items-center justify-center hover:bg-[#FAF8F5] focus-ring cursor-pointer"
                            >
                              <Plus size={12} weight="bold" aria-hidden="true" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.slug, item.size)}
                            aria-label={`Remove ${item.name} size ${item.size}`}
                            className="p-2 text-[#5C554F] hover:text-[#42050A] transition-colors duration-300 focus-ring cursor-pointer"
                          >
                            <Trash size={16} weight="regular" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="pt-4">
                <div className="h-px w-full bg-[#E8E2D9] mb-4" aria-hidden="true" />
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="body-5 text-[#5C554F]">Estimated subtotal</span>
                    <span className="title-3 text-[#141211]">₹{"{{subtotal}}"}</span>
                  </div>
                  <p className="caption-5 text-[#5C554F]">
                    Direct D2C checkout is queued for the upcoming store phase. Selected pieces stay saved in your bag.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <Link
                      href="/collection"
                      onClick={closeBag}
                      className="btn-main button-sm flex-1 justify-center"
                    >
                      <span>Continue browsing</span>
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
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
