"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowsClockwise,
  Package,
  ShieldCheck,
  Truck,
} from "@phosphor-icons/react";
import { formatInr } from "@/lib/types";
import { useStore } from "@/context/StoreContext";
import { RevealSection } from "./RevealSection";

export function FinalCta() {
  const { settings } = useStore();

  return (
    <RevealSection className="py-10 sm:py-20 px-3.5 sm:px-8 bg-[#FFFFFF]">
      <div className="max-w-[1440px] mx-auto rounded-xl sm:rounded-2xl bg-[#42050A] border border-[#560910] shadow-maroon-card p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-12">
        <div className="flex flex-col items-start gap-3.5 sm:gap-4 text-[#FAF7F2] max-w-[640px]">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 rounded-lg sm:rounded-full bg-[#560910] border border-[#6D1018]">
            <ShieldCheck
              size={14}
              weight="fill"
              className="text-[#DFBE8E] shrink-0"
              aria-hidden="true"
            />
            <span className="text-[10px] sm:text-xs tracking-[0.12em] sm:tracking-[0.16em] uppercase text-[#DFBE8E]">
              TRANSPARENT SIZING · {settings.returnWindow.toUpperCase()} SIZE EXCHANGE
            </span>
          </div>

          <h2 className="font-editorial text-2xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-balance text-[#FAF7F2]">
            Find your next staple short kurti
          </h2>
          <p className="body-6 sm:body-3 text-[#EFE6D8] max-w-[560px]">
            Explore hand-block printed short kurtis tailored with flared bell sleeves, breathable cotton, and adjustable corset backs — ready to ship across India.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1 sm:pt-2 w-full sm:w-auto">
            <Link
              href="/collection"
              className="btn-gold button-sm sm:button-md flex-1 sm:flex-initial justify-center"
            >
              <span>Shop collection</span>
              <ArrowRight size={15} weight="regular" aria-hidden="true" />
            </Link>
            <Link
              href="/account?tab=orders"
              className="inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg border border-[#DFBE8E]/40 text-[#FAF7F2] button-sm sm:button-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#DFBE8E] hover:bg-[#560910] flex-1 sm:flex-initial"
            >
              <Package size={15} weight="regular" aria-hidden="true" />
              <span>Track order</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5 sm:gap-3 lg:min-w-[300px]">
          <div className="p-3.5 rounded-xl bg-[#560910]/80 border border-[#6D1018] flex items-center gap-3 text-[#FAF7F2]">
            <Truck size={18} className="text-[#DFBE8E] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-xs font-medium font-numeric">
                Free shipping above {formatInr(settings.freeShippingThresholdInr)}
              </p>
              <p className="text-[11px] text-[#EFE6D8]/75">
                Delivered in {settings.shippingTimeline}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#560910]/80 border border-[#6D1018] flex items-center gap-3 text-[#FAF7F2]">
            <ArrowsClockwise
              size={18}
              className="text-[#DFBE8E] shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-medium">
                {settings.returnWindow} easy size exchange
              </p>
              <p className="text-[11px] text-[#EFE6D8]/75">
                Hassle-free fit swaps on unworn pieces
              </p>
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
}
