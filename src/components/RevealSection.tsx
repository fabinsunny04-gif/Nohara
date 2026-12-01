"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/motion";

interface RevealSectionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  id?: string;
  immediate?: boolean;
}

/**
 * Scroll-reveal wrapper adhering to landing_page_skill.md B7:
 * 32px upward motion, opacity 0 -> 1 over 700ms on cubic-bezier(0.22, 1, 0.36, 1),
 * triggered once via IntersectionObserver.
 */
export function RevealSection({
  children,
  className = "",
  delay = 0,
  id,
  immediate = false,
}: RevealSectionProps) {
  const ref = useRef<HTMLElement | null>(null);
  const shouldReduceMotion = usePrefersReducedMotion();
  const [revealed, setRevealed] = useState(immediate);

  useEffect(() => {
    const el = ref.current;
    if (!el || revealed) return;

    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.98) {
      const frame = window.requestAnimationFrame(() => setRevealed(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight) {
            setRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.01, rootMargin: "0px 0px 40px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [revealed]);

  const isVisible = Boolean(shouldReduceMotion) || immediate || revealed;

  return (
    <section
      ref={ref}
      id={id}
      style={{
        transitionDelay: isVisible && delay > 0 ? `${Math.round(delay * 1000)}ms` : "0ms",
      }}
      className={`transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        id ? "scroll-mt-20 sm:scroll-mt-28" : ""
      } ${
        isVisible
          ? "opacity-100 translate-y-0"
          : shouldReduceMotion
          ? "opacity-0 translate-y-0"
          : "opacity-0 translate-y-8"
      } ${className}`}
    >
      {children}
    </section>
  );
}
