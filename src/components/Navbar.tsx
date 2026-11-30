"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ShoppingBag,
  MagnifyingGlass,
  Sparkle,
  ArrowUpRight,
} from "@phosphor-icons/react";
import { useBag } from "@/context/BagContext";

const ANNOUNCEMENT_ITEMS = [
  "NOHARA BY KEZEIAH",
  "ROOTED BUT NEVER BASIC",
  "SCULPTED CORSET BACKS",
  "FLARED BELL SLEEVES",
  "NEW SHORT KURTI DROP",
];

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Collection", href: "/collection" },
  { label: "Reels", href: "/#reels" },
  { label: "Craft", href: "/#craft" },
  { label: "Lookbook", href: "/#community" },
  { label: "FAQ", href: "/#faq" },
];

const HOME_SCROLL_SECTIONS: Array<{ id: string; href: string }> = [
  { id: "collection", href: "/collection" },
  { id: "reels", href: "/#reels" },
  { id: "craft", href: "/#craft" },
  { id: "community", href: "/#community" },
  { id: "faq", href: "/#faq" },
];

export function Navbar() {
  const pathname = usePathname();
  const { totalCount, openBag } = useBag();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [activeHomeHref, setActiveHomeHref] = useState<string>("/");
  const prevPathnameRef = useRef<string | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const menuOpen = openPath === pathname;

  useEffect(() => {
    const prev = prevPathnameRef.current;
    prevPathnameRef.current = pathname;

    // Force top scroll on soft route changes so returning to `/` shows the top announcement marquee & full hero
    if (prev !== null && prev !== pathname && !window.location.hash) {
      const resetTop = () =>
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      resetTop();
      const raf = window.requestAnimationFrame(resetTop);
      const timer = window.setTimeout(resetTop, 60);
      return () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(timer);
      };
    }
  }, [pathname]);

  useEffect(() => {
    if (pathname !== "/") return;

    let rafId: number | null = null;

    const updateActiveSection = () => {
      rafId = null;
      const scrollY = window.scrollY;
      if (scrollY < 160) {
        setActiveHomeHref("/");
        return;
      }

      const thresholdY = Math.min(260, window.innerHeight * 0.35);
      let current = "/";

      for (const sec of HOME_SCROLL_SECTIONS) {
        const el = document.getElementById(sec.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= thresholdY) {
          current = sec.href;
        }
      }

      const nearBottom =
        window.innerHeight + scrollY >=
        document.documentElement.scrollHeight - 60;
      if (nearBottom) {
        current = "/#faq";
      }

      setActiveHomeHref(current);
    };

    const onScrollOrResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [pathname]);

  const setMenuOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    setOpenPath((prevOpenPath) => {
      const currentlyOpen = prevOpenPath === pathname;
      const resolved = typeof next === "function" ? next(currentlyOpen) : next;
      return resolved ? pathname : null;
    });
  };

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const isActive = (href: string) => {
    if (pathname === "/") {
      return activeHomeHref === href;
    }
    if (href === "/") return false;
    if (href === "/collection") {
      return pathname.startsWith("/collection") || pathname.startsWith("/products");
    }
    if (href.startsWith("/#")) return false;
    return pathname.startsWith(href);
  };

  return (
    <>
      <div
        aria-label="Store announcements"
        className="bg-[#42050A] text-[#FAF7F2] py-1.5 sm:py-2 overflow-hidden select-none"
      >
        <div className="flex w-max animate-marquee">
          {[0, 1, 2].map((dup) => (
            <div key={dup} className="flex items-center gap-8 px-4 shrink-0">
              {ANNOUNCEMENT_ITEMS.map((text) => (
                <span
                  key={`${dup}-${text}`}
                  className="inline-flex items-center gap-8 caption-5 tracking-[0.2em] text-[#FAF7F2] whitespace-nowrap"
                >
                  <span>{text}</span>
                  <Sparkle
                    size={10}
                    weight="fill"
                    className="text-[#DFBE8E]"
                    aria-hidden="true"
                  />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-8 pt-2 pb-2 sm:pt-3 grid grid-cols-3 items-center">
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-panel"
              className="md:hidden inline-flex items-center justify-center w-9 h-9 text-[#42050A] hover:bg-[#FAF7F2] active:scale-[0.98] focus-ring cursor-pointer"
            >
              <span className="relative w-5 h-4 flex flex-col justify-between items-center">
                <span
                  className={`block w-5 h-[1.5px] bg-[#42050A] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] origin-center ${
                    menuOpen ? "translate-y-[7px] rotate-45" : ""
                  }`}
                />
                <span
                  className={`block w-5 h-[1.5px] bg-[#42050A] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    menuOpen ? "opacity-0" : "opacity-100"
                  }`}
                />
                <span
                  className={`block w-5 h-[1.5px] bg-[#42050A] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] origin-center ${
                    menuOpen ? "-translate-y-[7px] -rotate-45" : ""
                  }`}
                />
              </span>
            </button>
          </div>

          <div className="flex justify-center">
            <Link
              href="/"
              aria-label="Nohara by Kezeiah home"
              className="inline-flex items-center justify-center py-1 px-2 transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:opacity-80 focus-ring"
            >
              <Image
                src="/brand/nohara-wordmark-maroon.png"
                alt="Nohara"
                width={160}
                height={31}
                className="h-5 sm:h-7 w-auto object-contain"
                priority
              />
            </Link>
          </div>

          <div className="flex items-center justify-end gap-2 sm:gap-4">
            <Link
              href="/collection"
              aria-label="Browse all collection pieces"
              className="p-2 text-[#141211] hover:text-[#42050A] transition-colors duration-300 focus-ring"
            >
              <MagnifyingGlass size={20} weight="regular" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={openBag}
              aria-label={`Open shopping bag, ${totalCount} items`}
              className="relative p-2 text-[#141211] hover:text-[#42050A] transition-colors duration-300 active:scale-[0.98] focus-ring cursor-pointer"
            >
              <ShoppingBag size={20} weight="regular" aria-hidden="true" />
              {totalCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#42050A] text-[#FAF7F2] text-xs font-semibold inline-flex items-center justify-center">
                  {totalCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex justify-center px-8 pb-3"
        >
          <ul className="flex items-center gap-8">
            {NAV_LINKS.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => {
                      if (item.href === "/" && pathname === "/") {
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }
                    }}
                    className={`caption-5 tracking-[0.14em] uppercase py-1 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-ring ${
                      active
                        ? "text-[#42050A] font-semibold border-b-[1.5px] border-[#42050A]"
                        : "text-[#141211] hover:text-[#42050A] border-b-[1.5px] border-transparent"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="h-px w-full bg-[#E6DDD1]" aria-hidden="true" />
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-nav-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 h-dvh bg-[#42050A]/95 backdrop-blur-xl text-[#FAF7F2] flex flex-col justify-between pt-8 pb-8 px-6 md:hidden"
          >
            <div>
              <div className="flex items-center justify-between pb-6">
                <Image
                  src="/brand/nohara-wordmark-gold.png"
                  alt="Nohara"
                  width={130}
                  height={25}
                  className="h-6 w-auto object-contain"
                />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="py-2 px-3 caption-4 uppercase tracking-wider text-[#DFBE8E] border border-[#DFBE8E]/40 focus-ring cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="h-px w-full bg-[#5B0A12] mb-6" aria-hidden="true" />

              <nav aria-label="Mobile links">
                <ul className="flex flex-col gap-4">
                  {NAV_LINKS.map((item, idx) => {
                    const delayMs = Math.min(idx * 60, 400) / 1000;
                    const active = isActive(item.href);
                    return (
                      <motion.li
                        key={item.href}
                        initial={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: 24 }
                        }
                        animate={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 1, y: 0 }
                        }
                        exit={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: 12 }
                        }
                        transition={{
                          duration: 0.45,
                          delay: delayMs,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        <Link
                          href={item.href}
                          onClick={() => setMenuOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={`flex items-center justify-between py-2 focus-ring ${
                            active ? "text-[#DFBE8E]" : "text-[#FAF7F2]"
                          }`}
                        >
                          <span className="font-editorial heading-4">
                            {item.label}
                          </span>
                          <ArrowUpRight size={18} weight="regular" aria-hidden="true" />
                        </Link>
                      </motion.li>
                    );
                  })}
                </ul>
              </nav>
            </div>

            <div className="pt-6">
              <div className="h-px w-full bg-[#5B0A12] mb-4" aria-hidden="true" />
              <p className="caption-4 tracking-[0.14em] uppercase text-[#DFBE8E]">
                NOHARA BY KEZEIAH
              </p>
              <p className="body-6 text-[#EFE6D8] mt-1">
                Modern. Rooted. Ours.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
