"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getServerReducedMotionSnapshot(): boolean {
  return false;
}

/** Lightweight SSR-safe replacement for framer-motion's useReducedMotion. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot
  );
}

/**
 * Two-phase presence hook for CSS enter/exit transitions without framer-motion.
 * `mounted` stays true during exit; `visible` drives CSS transition classes.
 */
export function usePresenceTransition(open: boolean, exitDurationMs = 350) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [keepingMounted, setKeepingMounted] = useState(open);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (open) {
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        setKeepingMounted(true);
        raf2 = window.requestAnimationFrame(() => {
          setEntered(true);
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        if (raf2) window.cancelAnimationFrame(raf2);
      };
    }

    if (!keepingMounted && !entered) return;

    const delay = prefersReducedMotion ? 0 : exitDurationMs;
    const timer = window.setTimeout(() => {
      setKeepingMounted(false);
      setEntered(false);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [open, exitDurationMs, prefersReducedMotion, keepingMounted, entered]);

  return {
    mounted: open || keepingMounted,
    visible: open && entered,
    prefersReducedMotion,
  };
}
