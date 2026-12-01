"use client";

import React, { useState } from "react";
import { CaretDown } from "@phosphor-icons/react";
import type { FaqItem } from "@/lib/types";
import { RevealSection } from "./RevealSection";

export function FaqSection({ faqs = [] }: { faqs?: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <RevealSection
      id="faq"
      className="py-10 sm:py-16 px-3.5 sm:px-8 bg-[#FAF7F2]"
    >
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-6 sm:mb-8">
          <span className="caption-5 tracking-[0.2em] uppercase text-[#42050A]">
            FAQ
          </span>
          <h2 className="font-editorial text-2xl sm:text-4xl font-medium tracking-tight text-[#42050A] mt-1">
            Quick answers
          </h2>
        </div>

        <div className="flex flex-col gap-2">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={faq.question}
                className={`border transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isOpen
                    ? "bg-[#FFFFFF] border-[#42050A]/40"
                    : "bg-[#FFFFFF]/80 border-[#E6DDD1] hover:border-[#42050A]/30"
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${idx}`}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full px-3.5 sm:px-4 py-2.5 sm:py-3 text-left flex items-center justify-between gap-3 sm:gap-4 focus-ring cursor-pointer"
                >
                  <span className="text-[13px] sm:text-sm font-medium text-[#141211]">
                    {faq.question}
                  </span>
                  <CaretDown
                    size={15}
                    weight="regular"
                    aria-hidden="true"
                    className={`text-[#42050A] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? "rotate-180" : "rotate-0"
                    }`}
                  />
                </button>
                {isOpen && (
                  <div
                    id={`faq-panel-${idx}`}
                    className="px-3.5 sm:px-4 pb-3 text-[#5C554F] caption-2"
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </RevealSection>
  );
}
