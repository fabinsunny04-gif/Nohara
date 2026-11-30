"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X, Ruler } from "@phosphor-icons/react";
import { SIZE_GUIDE_ROWS } from "@/data/catalog";

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function SizeGuideModal({ open, onClose }: SizeGuideModalProps) {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Nohara size guide"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={onClose}
            className="fixed inset-0 bg-[#141211]/50 backdrop-blur-sm"
          />

          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-lg rounded-sm bg-[#FFFFFF] border border-[#E8E2D9] p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <Ruler size={20} weight="regular" className="text-[#42050A] shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="font-editorial heading-5 text-[#141211]">
                    Kurti size guide
                  </h2>
                  <p className="caption-5 text-[#5C554F]">
                    Garment measurements in inches across XS to XXL
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close size guide"
                className="w-10 h-10 rounded-sm border border-[#E8E2D9] bg-[#FFFFFF] text-[#141211] inline-flex items-center justify-center hover:bg-[#FAF8F5] focus-ring cursor-pointer"
              >
                <X size={18} weight="regular" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 border border-[#E8E2D9] overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF8F5]">
                    <th className="py-2 px-3 caption-3 text-[#42050A]">Size</th>
                    <th className="py-2 px-3 caption-3 text-[#42050A]">Chest</th>
                    <th className="py-2 px-3 caption-3 text-[#42050A]">Waist</th>
                    <th className="py-2 px-3 caption-3 text-[#42050A]">Length</th>
                  </tr>
                </thead>
                <tbody>
                  {SIZE_GUIDE_ROWS.map((row) => (
                    <tr
                      key={row.size}
                      className="odd:bg-[#FFFFFF] even:bg-[#FAF8F5]"
                    >
                      <td className="py-2 px-3 body-4 text-[#141211]">
                        {row.size}
                      </td>
                      <td className="py-2 px-3 body-6 text-[#5C554F]">
                        {row.chest}
                      </td>
                      <td className="py-2 px-3 body-6 text-[#5C554F]">
                        {row.waist}
                      </td>
                      <td className="py-2 px-3 body-6 text-[#5C554F]">
                        {row.length}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 p-4 bg-[#FAF8F5] border border-[#E8E2D9]">
              <p className="title-4 text-[#141211]">Corset back fit note</p>
              <p className="body-6 text-[#5C554F] mt-1">
                Styles with lace up corset backs adapt up to 2 inches around the waist. Choose your usual bust size for crisp shoulder alignment.
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
