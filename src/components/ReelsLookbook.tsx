"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Play,
  Pause,
  SpeakerHigh,
  SpeakerSlash,
  ArrowRight,
  CaretLeft,
  CaretRight,
  InstagramLogo,
} from "@phosphor-icons/react";
import type { ReelShowcaseItem } from "@/lib/types";
import { useStore } from "@/context/StoreContext";
import { RevealSection } from "./RevealSection";

interface ReelCardProps {
  item: ReelShowcaseItem;
  isMuted: boolean;
  onToggleMute: () => void;
}

function ReelCard({ item, isMuted, onToggleMute }: ReelCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const userPausedRef = useRef(false);
  const isMutedRef = useRef(isMuted);

  useEffect(() => {
    isMutedRef.current = isMuted;
    const vid = videoRef.current;
    if (vid) vid.muted = isMuted;
  }, [isMuted]);

  // Defer loading heavy MP4 files until the card is close to the viewport
  useEffect(() => {
    const el = cardRef.current;
    if (!el || shouldLoad) return;

    const loadObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoad(true);
          loadObserver.disconnect();
        }
      },
      { rootMargin: "350px 300px" }
    );

    loadObserver.observe(el);
    return () => loadObserver.disconnect();
  }, [shouldLoad]);

  // Play muted when visible; pause automatically when scrolled out of view to save CPU/battery
  useEffect(() => {
    if (!shouldLoad) return;
    const vid = videoRef.current;
    if (!vid) return;

    const playObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (visible) {
          if (!userPausedRef.current && vid.paused) {
            vid.muted = isMutedRef.current;
            vid.play().catch(() => {
              setIsPlaying(!vid.paused);
            });
          }
        } else if (!vid.paused) {
          vid.pause();
        }
      },
      { threshold: 0.25 }
    );

    playObserver.observe(vid);
    return () => playObserver.disconnect();
  }, [shouldLoad]);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      userPausedRef.current = false;
      vid.play().catch(() => {});
      setIsPlaying(true);
    } else {
      userPausedRef.current = true;
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleMuteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const vid = videoRef.current;
    if (vid) {
      const nextMuted = !isMuted;
      vid.muted = nextMuted;
      if (!nextMuted && vid.paused) {
        userPausedRef.current = false;
        vid.play().catch(() => {});
      }
    }
    onToggleMute();
  };

  return (
    <article
      ref={cardRef}
      className="group w-[176px] sm:w-[232px] md:w-[248px] shrink-0 snap-start p-1.5 rounded-xl bg-[#42050A] border border-[#5B0A12] shadow-maroon-card flex flex-col justify-between transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1"
    >
      <div>
        <div className="relative aspect-[9/14] w-full rounded-lg overflow-hidden bg-[#141211]">
          <Image
            src={item.posterSrc}
            alt={item.title}
            fill
            sizes="(max-width: 640px) 176px, 248px"
            className="object-cover"
          />
          {shouldLoad && (
            <video
              ref={videoRef}
              src={item.videoSrc}
              preload="metadata"
              autoPlay
              muted={isMuted}
              loop
              playsInline
              onClick={togglePlay}
              onLoadedData={() => setVideoReady(true)}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              className={`relative z-[1] w-full h-full object-cover cursor-pointer transition-opacity duration-300 ${
                videoReady ? "opacity-100" : "opacity-0"
              }`}
            />
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-16 sm:h-20 bg-gradient-to-t from-[#140204]/80 to-transparent"
          />

          <div className="absolute bottom-2 left-2 right-2 sm:bottom-2.5 sm:left-2.5 sm:right-2.5 z-[3] flex items-center justify-between gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
              className="inline-flex items-center gap-1.5 py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-md bg-[#FAF7F2]/90 backdrop-blur-md text-[#42050A] text-[11px] sm:text-xs font-medium transition-transform duration-300 hover:scale-[1.03] active:scale-[0.98] focus-ring cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause size={12} weight="fill" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play size={12} weight="fill" aria-hidden="true" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleMuteClick}
              aria-pressed={!isMuted}
              aria-label={isMuted ? `Unmute ${item.title}` : `Mute ${item.title}`}
              title={isMuted ? "Unmute reel" : "Mute reel"}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md backdrop-blur-md inline-flex items-center justify-center transition-all duration-300 hover:scale-[1.03] active:scale-[0.98] focus-ring cursor-pointer ${
                isMuted
                  ? "bg-[#FAF7F2]/90 text-[#42050A]"
                  : "bg-[#DFBE8E] text-[#2C0307] shadow-sm"
              }`}
            >
              {isMuted ? (
                <SpeakerSlash size={13} weight="regular" aria-hidden="true" />
              ) : (
                <SpeakerHigh size={13} weight="fill" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="px-1 sm:px-1.5 pt-2.5 sm:pt-3">
          <span className="text-[11px] sm:text-xs text-[#DFBE8E] block truncate">
            {item.credit}
          </span>
          <h3 className="text-[13px] sm:text-sm font-medium text-[#FAF7F2] mt-0.5 truncate">
            {item.title}
          </h3>
          <p className="hidden sm:line-clamp-2 caption-5 text-[#EFE6D8]/85 mt-1">
            {item.subtitle}
          </p>
        </div>
      </div>

      <div className="px-1 sm:px-1.5 pt-2 pb-1">
        <Link
          href={`/products/${item.productSlug}`}
          className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-[#DFBE8E] hover:text-[#FAF7F2] transition-colors duration-300 focus-ring rounded"
        >
          <span>Shop piece</span>
          <ArrowRight size={12} weight="regular" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

function ReelControls({
  compact = false,
  canPrev,
  canNext,
  instagramUrl,
  onScroll,
}: {
  compact?: boolean;
  canPrev: boolean;
  canNext: boolean;
  instagramUrl: string;
  onScroll: (direction: -1 | 1) => void;
}) {
  const btnSize = compact ? "w-9 h-9" : "w-10 h-10";
  const iconSize = compact ? 16 : 18;
  const baseBtn = `${btnSize} rounded-full border border-[#6D1018] bg-[#42050A] text-[#DFBE8E] inline-flex items-center justify-center transition-all duration-300 hover:bg-[#DFBE8E] hover:text-[#2C0307] hover:border-[#DFBE8E] focus-ring`;

  return (
    <div className={`flex items-center shrink-0 ${compact ? "gap-1.5" : "gap-2"}`}>
      <a
        href={instagramUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Visit @nohara.in on Instagram"
        title="@nohara.in on Instagram"
        className={baseBtn}
      >
        <InstagramLogo size={iconSize} weight="regular" aria-hidden="true" />
      </a>
      <button
        type="button"
        onClick={() => onScroll(-1)}
        disabled={!canPrev}
        aria-label={compact ? "Scroll reels left mobile" : "Scroll reels left"}
        className={`${baseBtn} disabled:opacity-35 disabled:pointer-events-none cursor-pointer`}
      >
        <CaretLeft size={iconSize} weight="bold" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onScroll(1)}
        disabled={!canNext}
        aria-label={compact ? "Scroll reels right mobile" : "Scroll reels right"}
        className={`${baseBtn} disabled:opacity-35 disabled:pointer-events-none cursor-pointer`}
      >
        <CaretRight size={iconSize} weight="bold" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ReelsLookbook({
  reels = [],
}: {
  reels?: ReelShowcaseItem[];
}) {
  const { settings } = useStore();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [unmutedReelId, setUnmutedReelId] = useState<string | null>(null);

  const toggleMuteForReel = (reelId: string) => {
    setUnmutedReelId((prev) => (prev === reelId ? null : reelId));
  };

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanPrev(scrollLeft > 4);
    setCanNext(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [updateScrollState]);

  const scrollByCards = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <RevealSection
      id="reels"
      className="py-12 sm:py-20 px-3.5 sm:px-8 bg-[#2C0307] text-[#FAF7F2]"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-8">
          <div className="flex items-end justify-between gap-3">
            <div>
              <span className="caption-5 sm:caption-4 tracking-[0.2em] uppercase text-[#DFBE8E]">
                IN MOTION
              </span>
              <h2 className="font-editorial text-2xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-balance text-[#FAF7F2] mt-1 sm:mt-2">
                Campaign reels
              </h2>
            </div>

            <div className="md:hidden">
              <ReelControls
                compact
                canPrev={canPrev}
                canNext={canNext}
                instagramUrl={settings.instagramUrl}
                onScroll={scrollByCards}
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <p className="caption-2 text-[#EFE6D8]/85 max-w-[360px]">
              Watch how every bell sleeve, halter back, and corset tie moves in real daylight.
            </p>
            <div className="hidden md:block">
              <ReelControls
                canPrev={canPrev}
                canNext={canNext}
                instagramUrl={settings.instagramUrl}
                onScroll={scrollByCards}
              />
            </div>
          </div>
        </div>

        <div
          ref={trackRef}
          onScroll={updateScrollState}
          role="region"
          aria-label="Campaign reels slider"
          className="flex items-stretch gap-3 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1"
        >
          {reels.map((item) => (
            <ReelCard
              key={item.id}
              item={item}
              isMuted={unmutedReelId !== item.id}
              onToggleMute={() => toggleMuteForReel(item.id)}
            />
          ))}
        </div>
      </div>
    </RevealSection>
  );
}
