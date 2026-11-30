"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { RevealSection } from "./RevealSection";

export function ProblemSolution() {
  return (
    <RevealSection className="bg-[#42050A] text-[#FAF7F2] py-12 sm:py-24 px-3.5 sm:px-8">
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-center">
        <div className="lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-6">
          <Link
            href="/products/zalima"
            className="group p-1.5 sm:p-2 rounded-xl sm:rounded-2xl bg-[#560910] border border-[#6D1018] shadow-maroon-card flex flex-col gap-1.5 sm:gap-2 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 focus-ring"
          >
            <div className="relative aspect-[3/4] w-full rounded-lg overflow-hidden bg-[#2C0307]">
              <Image
                src="/products/zalima-back.jpg"
                alt="Back view of Zalima Short Kurti showing open back corset ties"
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
              />
            </div>
            <span className="px-1.5 sm:px-2 pb-1 text-[11px] sm:text-xs font-medium text-[#DFBE8E] truncate">
              Zalima · Open corset back
            </span>
          </Link>

          <Link
            href="/products/chandhini"
            className="group p-1.5 sm:p-2 rounded-xl sm:rounded-2xl bg-[#560910] border border-[#6D1018] shadow-maroon-card flex flex-col gap-1.5 sm:gap-2 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 focus-ring"
          >
            <div className="relative aspect-[3/4] w-full rounded-lg overflow-hidden bg-[#2C0307]">
              <Image
                src="/products/vismaya-back.jpg"
                alt="Back view of Chandhini Short Kurti showing full corset lacing"
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
              />
            </div>
            <span className="px-1.5 sm:px-2 pb-1 text-[11px] sm:text-xs font-medium text-[#DFBE8E] truncate">
              Chandhini · Lace up back
            </span>
          </Link>
        </div>

        <div className="lg:col-span-6 flex flex-col items-start gap-4 sm:gap-6 lg:pl-8">
          <span className="caption-4 tracking-[0.2em] uppercase text-[#DFBE8E]">
            THE FIT DIFFERENCE
          </span>
          <h2 className="font-editorial text-2xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-balance text-[#FAF7F2]">
            Traditional prints without the boxy waist
          </h2>
          <p className="body-6 sm:body-3 text-[#EFE6D8] max-w-[520px]">
            Ordinary cotton kurtis hang flat through the torso. Nohara pairs traditional Indian print motifs with corset back lacing and contoured hip slits so every piece shapes cleanly to your frame.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 w-full pt-1 sm:pt-2">
            <div className="p-3.5 sm:p-4 rounded-xl bg-[#560910] border border-[#6D1018]">
              <h3 className="title-4 text-[#DFBE8E]">Adjustable corset ties</h3>
              <p className="caption-2 sm:body-6 text-[#EFE6D8] mt-1">
                Customize waist tension up to two inches without extra tailoring.
              </p>
            </div>
            <div className="p-3.5 sm:p-4 rounded-xl bg-[#560910] border border-[#6D1018]">
              <h3 className="title-4 text-[#DFBE8E]">Clean collarbone cuts</h3>
              <p className="caption-2 sm:body-6 text-[#EFE6D8] mt-1">
                Halter necks, square collars, deep U and V cuts, and fine noodle straps built for daily layering.
              </p>
            </div>
          </div>

          <Link href="/products/zalima" className="btn-gold button-sm mt-1 sm:mt-2">
            <span>Inspect corset detailing</span>
            <ArrowRight size={14} weight="regular" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </RevealSection>
  );
}
