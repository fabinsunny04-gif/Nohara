"use client";

import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

const LINES = [
  "Modern. Rooted. Ours.",
  "Wearing kurtas with denim, bangles with sneakers, carrying tradition into everyday life.",
];

const WORDS_WITH_BREAKS: Array<{ word: string; lineBreak?: boolean }> = LINES.flatMap(
  (line, lineIndex) => {
    const words = line.split(" ");
    return words.map((word, wordIndex) => ({
      word,
      lineBreak: lineIndex < LINES.length - 1 && wordIndex === words.length - 1,
    }));
  }
);

export function TaglineReveal() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const shouldReduceMotion = useReducedMotion();
  const [activeCount, setActiveCount] = useState<number>(0);

  useEffect(() => {
    if (shouldReduceMotion) {
      return;
    }

    let rafId: number | null = null;

    const updateVisibleWords = () => {
      rafId = null;
      const triggerY = window.innerHeight * 0.72;
      let count = 0;
      for (let i = 0; i < wordRefs.current.length; i++) {
        const el = wordRefs.current[i];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= triggerY) {
          count = i + 1;
        }
      }
      setActiveCount((prev) => Math.max(prev, count));
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateVisibleWords);
    };

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [shouldReduceMotion]);

  return (
    <section
      aria-label="Our story"
      className="py-12 sm:py-24 px-4 sm:px-8 bg-[#F3ECE1]"
    >
      <div ref={containerRef} className="max-w-[680px] mx-auto text-center">
        <p className="text-[11px] sm:text-xs font-medium tracking-[0.22em] uppercase text-[#42050A] mb-3 sm:mb-4">
          OUR STORY
        </p>
        <h2 className="font-editorial text-2xl sm:text-4xl lg:text-5xl font-medium tracking-tight leading-snug sm:leading-tight">
          {WORDS_WITH_BREAKS.map((entry, idx) => {
            const isActive = shouldReduceMotion || idx < activeCount;
            return (
              <React.Fragment key={`${entry.word}-${idx}`}>
                <span
                  ref={(el) => {
                    wordRefs.current[idx] = el;
                  }}
                  className={`inline-block mr-2 sm:mr-3 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? "text-[#42050A] opacity-100"
                      : "text-[#42050A] opacity-25"
                  }`}
                >
                  {entry.word}
                </span>
                {entry.lineBreak && <br />}
              </React.Fragment>
            );
          })}
        </h2>
        <p className="body-6 sm:body-5 text-[#5C554F] max-w-[540px] mx-auto mt-4 sm:mt-6">
          Tradition does not have to stay untouched to stay meaningful. Nohara by Kezeiah was born from the balance between our roots and everything new, creating familiar silhouettes meant to be worn proudly every day.
        </p>
      </div>
    </section>
  );
}
