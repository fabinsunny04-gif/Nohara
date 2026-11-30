"use client";

import React, { useState } from "react";
import { CaretDown } from "@phosphor-icons/react";
import { RevealSection } from "./RevealSection";

const FAQS = [
  {
    question: "How does the corset back adjust?",
    answer:
      "Lace up eyelets along the back let you adjust waist fit by up to two inches while keeping shoulder alignment structured.",
  },
  {
    question: "Which size should I pick?",
    answer:
      "Choose your size by chest measurement in the XS to XXL size guide on each product page.",
  },
  {
    question: "How do bell sleeves and noodle straps fit?",
    answer:
      "Bell sleeves stay fitted above the elbow and flare smoothly below, while noodle strap pieces pair adjustable ties with open corset backs.",
  },
  {
    question: "How should I wash block printed pieces?",
    answer:
      "Hand wash separately in cold water with mild detergent and dry flat in shade.",
  },
  {
    question: "When will online checkout open?",
    answer:
      "Direct online payments and domestic shipping ({{shippingTimeline}}) launch next. Items added to your bag stay saved locally.",
  },
  {
    question: "Will size exchanges be supported?",
    answer:
      "Unworn pieces with original tags qualify for size exchanges within {{returnWindow}} once direct checkout launches.",
  },
];

export function FaqSection() {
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
          {FAQS.map((faq, idx) => {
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
