"use client";

import React from "react";
import Image from "next/image";
import { RevealSection } from "./RevealSection";

const PILLARS = [
  {
    num: "01",
    title: "Sculpted corset waist",
    description:
      "Woven eyelets and back ties adapt smoothly across your natural waist for a tailored everyday fit.",
  },
  {
    num: "02",
    title: "Sweeping bell sleeves",
    description:
      "Fitted through the upper arm and flared cleanly below the elbow for breathable ease.",
  },
  {
    num: "03",
    title: "Expressive block prints",
    description:
      "Crimson botanicals, espresso medallions, and charcoal mandalas grounded in Indian textile heritage.",
  },
  {
    num: "04",
    title: "Denim to evening versatility",
    description:
      "Hip length side slits drape cleanly over wide leg jeans, linen trousers, and tailored shorts.",
  },
];

export function BenefitsGrid() {
  return (
    <RevealSection
      id="craft"
      className="bg-[#FAF7F2] py-12 sm:py-24 px-3.5 sm:px-8"
    >
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start">
        <div className="lg:col-span-6 flex flex-col gap-4 sm:gap-6">
          <span className="caption-5 sm:caption-4 tracking-[0.2em] uppercase text-[#42050A]">
            CRAFT AND PROPORTION
          </span>
          <h2 className="font-editorial text-2xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-balance text-[#42050A] max-w-[520px]">
            Built for sunlit mornings and warm city nights
          </h2>

          <div className="p-1.5 sm:p-2 rounded-xl sm:rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1] shadow-soft">
            <div className="relative aspect-[16/9] w-full rounded-lg sm:rounded-xl overflow-hidden bg-[#F3ECE1]">
              <Image
                src="/editorial/playdate-hammock.jpg"
                alt="Two women wearing printed Nohara short kurtis outdoors on a woven hammock"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <p className="caption-5 sm:caption-2 text-[#5C554F] px-2 pt-2.5 pb-1">
              Styled in daylight · Breathable block printed silhouettes crafted by Nohara by Kezeiah.
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col gap-2.5 sm:gap-3">
          {PILLARS.map((pillar) => (
            <div
              key={pillar.num}
              className="p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1] flex items-start gap-3.5 sm:gap-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#42050A]/50 hover:shadow-soft"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#42050A] text-[#DFBE8E] font-numeric text-sm sm:text-base font-semibold shrink-0">
                {pillar.num}
              </span>
              <div>
                <h3 className="title-4 sm:title-3 text-[#141211]">{pillar.title}</h3>
                <p className="caption-2 sm:body-6 text-[#5C554F] mt-1">
                  {pillar.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </RevealSection>
  );
}
