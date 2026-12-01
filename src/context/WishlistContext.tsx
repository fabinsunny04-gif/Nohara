"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { useStore } from "./StoreContext";

interface WishlistContextValue {
  slugs: string[];
  wishlistCount: number;
  isWishlisted: (slug: string) => boolean;
  toggleWishlist: (slug: string) => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);
const WISHLIST_KEY = "nohara_wishlist_v1";
const WISHLIST_EVENT = "nohara-wishlist-update";
const EMPTY_SLUGS: string[] = [];

let cachedRaw: string | null = null;
let cachedParsed: string[] = EMPTY_SLUGS;

function getWishlistSnapshot(): string[] {
  try {
    const raw = window.localStorage.getItem(WISHLIST_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_SLUGS;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed) ? parsed.filter((s) => typeof s === "string") : EMPTY_SLUGS;
    return cachedParsed;
  } catch {
    return EMPTY_SLUGS;
  }
}

function getServerSnapshot(): string[] {
  return EMPTY_SLUGS;
}

function subscribeWishlist(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(WISHLIST_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(WISHLIST_EVENT, cb);
  };
}

function writeWishlist(next: string[]) {
  const deduped = Array.from(new Set(next));
  try {
    const raw = JSON.stringify(deduped);
    cachedRaw = raw;
    cachedParsed = deduped;
    window.localStorage.setItem(WISHLIST_KEY, raw);
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new Event(WISHLIST_EVENT));
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { profile, trackEvent } = useStore();
  const slugs = useSyncExternalStore(
    subscribeWishlist,
    getWishlistSnapshot,
    getServerSnapshot
  );
  const syncedUserRef = useRef<string | null>(null);

  // Merge guest localStorage wishlist into Supabase once user signs in
  useEffect(() => {
    if (!profile?.id) {
      syncedUserRef.current = null;
      return;
    }
    if (syncedUserRef.current === profile.id) return;
    syncedUserRef.current = profile.id;

    (async () => {
      try {
        const local = getWishlistSnapshot();
        if (local.length > 0) {
          await fetch("/api/account/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slugs: local }),
          });
        }
        const res = await fetch("/api/account/wishlist", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { slugs?: string[] };
          if (Array.isArray(data.slugs)) {
            writeWishlist([...data.slugs, ...local]);
          }
        }
      } catch {
        // Keep local wishlist intact
      }
    })();
  }, [profile?.id]);

  const isWishlisted = useCallback(
    (slug: string) => slugs.includes(slug),
    [slugs]
  );

  const toggleWishlist = useCallback(
    (slug: string) => {
      const current = getWishlistSnapshot();
      const exists = current.includes(slug);
      const next = exists ? current.filter((s) => s !== slug) : [slug, ...current];
      writeWishlist(next);

      trackEvent({
        eventType: "wishlist_toggle",
        productSlug: slug,
        metadata: { action: exists ? "remove" : "add" },
      });

      if (profile?.id) {
        if (exists) {
          fetch(`/api/account/wishlist?slug=${encodeURIComponent(slug)}`, {
            method: "DELETE",
          }).catch(() => {});
        } else {
          fetch("/api/account/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug }),
          }).catch(() => {});
        }
      }
    },
    [profile?.id, trackEvent]
  );

  const value = useMemo<WishlistContextValue>(
    () => ({
      slugs,
      wishlistCount: slugs.length,
      isWishlisted,
      toggleWishlist,
    }),
    [slugs, isWishlisted, toggleWishlist]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }
  return ctx;
}
