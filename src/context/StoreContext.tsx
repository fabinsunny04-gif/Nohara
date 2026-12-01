"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  hasSupabaseAuthCookieInHeader,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import type {
  NoharaProduct,
  SizeGuideRow,
  StoreSettings,
  UserProfile,
} from "@/lib/types";

interface TrackPayload {
  eventType:
    | "page_view"
    | "product_view"
    | "add_to_bag"
    | "wishlist_toggle"
    | "checkout_started"
    | "coupon_applied";
  path?: string;
  productSlug?: string;
  metadata?: Record<string, unknown>;
}

interface StoreContextValue {
  products: NoharaProduct[];
  settings: StoreSettings;
  sizeGuideRows: SizeGuideRow[];
  profile: UserProfile | null;
  authLoading: boolean;
  isAdmin: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
  trackEvent: (payload: TrackPayload) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const SESSION_KEY = "nohara_analytics_sid_v1";

function getClientSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const generated = crypto.randomUUID();
    window.sessionStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return "anon";
  }
}

export function StoreProvider({
  initialProducts,
  initialSettings,
  initialSizeGuide,
  initialProfile,
  children,
}: {
  initialProducts: NoharaProduct[];
  initialSettings: StoreSettings;
  initialSizeGuide: SizeGuideRow[];
  initialProfile: UserProfile | null;
  children: React.ReactNode;
}) {
  const [profile, setProfile] = useState<UserProfile | null>(initialProfile);
  const [authLoading, setAuthLoading] = useState(false);
  const trackedPathsRef = useRef<Set<string>>(new Set());
  const authUnsubRef = useRef<(() => void) | null>(null);
  const authAttachingRef = useRef(false);

  const fetchProfileFromApi = useCallback(async (): Promise<UserProfile | null> => {
    setAuthLoading(true);
    try {
      const res = await fetch("/api/account/profile", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as { profile?: UserProfile };
        const nextProfile = json.profile ?? null;
        setProfile(nextProfile);
        return nextProfile;
      }
      setProfile(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const ensureAuthSubscribed = useCallback(async () => {
    if (!isSupabaseConfigured() || authUnsubRef.current || authAttachingRef.current) {
      return;
    }
    authAttachingRef.current = true;
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      if (!supabase) return;

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(
        (_event: unknown, session: { user?: unknown } | null) => {
          if (!session?.user) {
            setProfile(null);
          } else {
            void fetchProfileFromApi();
          }
        }
      );

      authUnsubRef.current = () => subscription.unsubscribe();
    } finally {
      authAttachingRef.current = false;
    }
  }, [fetchProfileFromApi]);

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    if (!isSupabaseConfigured()) {
      setProfile(null);
      return null;
    }
    const nextProfile = await fetchProfileFromApi();
    void ensureAuthSubscribed();
    return nextProfile;
  }, [ensureAuthSubscribed, fetchProfileFromApi]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const maybeAttach = () => {
      if (
        typeof document !== "undefined" &&
        hasSupabaseAuthCookieInHeader(document.cookie)
      ) {
        void ensureAuthSubscribed();
      }
    };

    maybeAttach();

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        maybeAttach();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (authUnsubRef.current) {
        authUnsubRef.current();
        authUnsubRef.current = null;
      }
    };
  }, [ensureAuthSubscribed]);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured()) {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    }
    setProfile(null);
  }, []);

  const trackEvent = useCallback((payload: TrackPayload) => {
    if (typeof window === "undefined") return;
    try {
      const body = JSON.stringify({
        ...payload,
        sessionId: getClientSessionId(),
        path: payload.path || window.location.pathname,
        referrer: document.referrer || undefined,
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          "/api/analytics/track",
          new Blob([body], { type: "application/json" })
        );
      } else {
        fetch("/api/analytics/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // Ignore analytics errors
    }
  }, []);

  // Track initial view safely once per path mount
  useEffect(() => {
    const path = window.location.pathname;
    if (!trackedPathsRef.current.has(path)) {
      trackedPathsRef.current.add(path);
      trackEvent({ eventType: "page_view", path });
    }
  }, [trackEvent]);

  const value = useMemo<StoreContextValue>(
    () => ({
      products: initialProducts,
      settings: initialSettings,
      sizeGuideRows: initialSizeGuide,
      profile,
      authLoading,
      isAdmin: profile?.role === "admin",
      signOut,
      refreshProfile,
      trackEvent,
    }),
    [
      initialProducts,
      initialSettings,
      initialSizeGuide,
      profile,
      authLoading,
      signOut,
      refreshProfile,
      trackEvent,
    ]
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
