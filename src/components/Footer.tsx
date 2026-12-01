"use client";

import React, { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { InstagramLogo, ArrowUpRight } from "@phosphor-icons/react";
import { useStore } from "@/context/StoreContext";

const COOKIE_KEY = "nohara_cookie_ack_v1";
const COOKIE_EVENT = "nohara-cookie-ack";

function subscribeCookieAck(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(COOKIE_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(COOKIE_EVENT, cb);
  };
}

function getCookieAckSnapshot(): boolean {
  try {
    return window.localStorage.getItem(COOKIE_KEY) !== "accepted";
  } catch {
    return false;
  }
}

function getServerCookieAckSnapshot(): boolean {
  return false;
}

export function Footer() {
  const { products, settings, profile, isAdmin } = useStore();
  const showCookieNotice = useSyncExternalStore(
    subscribeCookieAck,
    getCookieAckSnapshot,
    getServerCookieAckSnapshot
  );

  const dropLinks = useMemo(
    () =>
      products.slice(0, 10).map((p) => ({
        href: `/products/${p.slug}`,
        label: p.name.replace(" Short Kurti", ""),
      })),
    [products]
  );

  const dismissCookie = () => {
    try {
      window.localStorage.setItem(COOKIE_KEY, "accepted");
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(COOKIE_EVENT));
  };

  return (
    <>
      <footer className="bg-[#2C0307] text-[#FAF7F2] border-t border-[#5B0B12] pt-8 sm:pt-16 pb-6 sm:pb-10 px-4 sm:px-8">
        <div className="max-w-[1440px] mx-auto">
          <div className="grid grid-cols-2 lg:grid-cols-12 gap-x-6 gap-y-6 lg:gap-y-8 pb-5 sm:pb-12">
            <div className="col-span-2 lg:col-span-5 flex flex-col items-start gap-2.5 sm:gap-5">
              <div className="w-full flex items-center justify-between gap-4 lg:flex-col lg:items-start lg:gap-5">
                <Link
                  href="/"
                  aria-label="Nohara by Kezeiah home"
                  className="focus-ring inline-block rounded-sm"
                >
                  <Image
                    src="/brand/logo-kezeiah-gold.png"
                    alt="Nohara by Kezeiah crest and wordmark"
                    width={260}
                    height={178}
                    className="h-16 sm:h-24 lg:h-32 w-auto object-contain"
                  />
                </Link>
                <p className="hidden lg:block body-6 text-[#EFE6D8]/90 max-w-[340px]">
                  {settings.tagline} Contemporary Indian short kurtis tailored by {settings.brandName}.
                </p>
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full border border-[#6D1018] bg-[#42050A] text-[#DFBE8E] text-xs font-medium hover:bg-[#DFBE8E] hover:text-[#2C0307] hover:border-[#DFBE8E] transition-colors duration-300 focus-ring shrink-0"
                >
                  <InstagramLogo size={14} weight="regular" aria-hidden="true" />
                  <span>@nohara.in</span>
                  <ArrowUpRight size={12} weight="regular" aria-hidden="true" />
                </a>
              </div>
              <p className="lg:hidden text-xs text-[#EFE6D8]/85">
                {settings.tagline} Contemporary Indian short kurtis.
              </p>
            </div>

            <div className="col-span-1 lg:col-span-2 lg:order-2 flex flex-col gap-2 sm:gap-3">
              <p className="text-[11px] sm:text-xs font-medium tracking-[0.18em] uppercase text-[#DFBE8E]">
                Explore
              </p>
              <ul className="flex flex-col gap-1.5 sm:gap-2 mt-0.5">
                <li>
                  <Link
                    href="/collection"
                    className="text-xs sm:text-sm text-[#FAF7F2]/90 hover:text-[#DFBE8E] transition-colors duration-300 focus-ring"
                  >
                    All 11 pieces
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#collection"
                    className="text-xs sm:text-sm text-[#FAF7F2]/90 hover:text-[#DFBE8E] transition-colors duration-300 focus-ring"
                  >
                    Signature drop
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#reels"
                    className="text-xs sm:text-sm text-[#FAF7F2]/90 hover:text-[#DFBE8E] transition-colors duration-300 focus-ring"
                  >
                    Campaign reels
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#community"
                    className="text-xs sm:text-sm text-[#FAF7F2]/90 hover:text-[#DFBE8E] transition-colors duration-300 focus-ring"
                  >
                    Community
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#craft"
                    className="text-xs sm:text-sm text-[#FAF7F2]/90 hover:text-[#DFBE8E] transition-colors duration-300 focus-ring"
                  >
                    Craft & fit
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-1 lg:col-span-2 lg:order-4 flex flex-col gap-2 sm:gap-3">
              <p className="text-[11px] sm:text-xs font-medium tracking-[0.18em] uppercase text-[#DFBE8E]">
                Support
              </p>
              <ul className="flex flex-col gap-1.5 sm:gap-2 mt-0.5">
                <li>
                  <Link
                    href="/account?tab=orders"
                    className="text-xs sm:text-sm text-[#FAF7F2]/90 hover:text-[#DFBE8E] transition-colors duration-300 focus-ring"
                  >
                    Track order
                  </Link>
                </li>
                <li>
                  <Link
                    href={profile ? "/account" : "/login"}
                    className="text-xs sm:text-sm text-[#FAF7F2]/90 hover:text-[#DFBE8E] transition-colors duration-300 focus-ring"
                  >
                    {profile ? "My account" : "Sign in"}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#faq"
                    className="text-xs sm:text-sm text-[#FAF7F2]/90 hover:text-[#DFBE8E] transition-colors duration-300 focus-ring"
                  >
                    Quick answers
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy"
                    className="text-xs sm:text-sm text-[#FAF7F2]/90 hover:text-[#DFBE8E] transition-colors duration-300 focus-ring"
                  >
                    Privacy policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms"
                    className="text-xs sm:text-sm text-[#FAF7F2]/90 hover:text-[#DFBE8E] transition-colors duration-300 focus-ring"
                  >
                    Terms of use
                  </Link>
                </li>
                {isAdmin && (
                  <li>
                    <Link
                      href="/admin"
                      className="text-xs sm:text-sm text-[#DFBE8E] hover:underline focus-ring"
                    >
                      Admin dashboard
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            <div className="hidden lg:flex lg:col-span-3 lg:order-3 flex-col gap-3">
              <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#DFBE8E]">
                Silhouettes
              </p>
              <ul className="grid grid-cols-2 gap-x-6 gap-y-2 mt-0.5">
                {dropLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-sm text-[#FAF7F2]/90 hover:text-[#DFBE8E] transition-colors duration-300 focus-ring"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border-t border-[#4E070D] pt-4 sm:pt-6 flex flex-col sm:flex-row items-center justify-between gap-1.5 text-center sm:text-left">
            <p className="text-[11px] sm:text-xs text-[#EFE6D8]/75">
              Nohara by Kezeiah · India
            </p>
            <p className="text-[11px] sm:text-xs text-[#DFBE8E]/90">
              © 2026 Nohara by Kezeiah. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      {showCookieNotice && (
        <aside
          aria-label="Cookie preferences"
          className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-md z-30 py-2 px-3 rounded-sm bg-[#FFFFFF]/95 backdrop-blur-md border border-[#E8E2D9] shadow-sm flex items-center justify-between gap-3"
        >
          <p className="caption-5 text-[#141211]">
            Uses local storage for your saved bag items.{" "}
            <Link
              href="/privacy"
              className="caption-4 text-[#42050A] underline focus-ring"
            >
              Privacy
            </Link>
          </p>
          <button
            type="button"
            onClick={dismissCookie}
            className="btn-main button-xsm shrink-0"
          >
            Got it
          </button>
        </aside>
      )}
    </>
  );
}
