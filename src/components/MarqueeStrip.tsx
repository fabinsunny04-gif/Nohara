"use client";

import React from "react";
import { Sparkle } from "@phosphor-icons/react";

const ITEMS = [
  "ROOTED BUT NEVER BASIC",
  "SCULPTED CORSET BACKS",
  "FLARED BELL SLEEVES",
  "NOODLE STRAP SILHOUETTES",
  "ARTISAN BLOCK PRINTS",
  "NOHARA BY KEZEIAH",
];

export function MarqueeStrip() {
  return (
    <div
      aria-label="Brand highlights"
      className="bg-[#42050A] text-[#DFBE8E] py-3 overflow-hidden select-none"
    >
      <div className="flex w-max animate-marquee">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex items-center gap-8 px-4 shrink-0">
            {ITEMS.map((text) => (
              <span
                key={`${dup}-${text}`}
                className="inline-flex items-center gap-8 caption-4 tracking-[0.2em] whitespace-nowrap"
              >
                <span>{text}</span>
                <Sparkle size={12} weight="fill" className="text-[#DFBE8E]/75" aria-hidden="true" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
