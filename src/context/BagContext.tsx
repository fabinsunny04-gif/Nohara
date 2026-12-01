"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { formatInr, type ProductSize } from "@/lib/types";
import { useStore } from "./StoreContext";

export interface BagItem {
  slug: string;
  name: string;
  size: ProductSize;
  quantity: number;
  image: string;
  priceInr?: number;
  priceLabel: string;
}

interface BagContextValue {
  items: BagItem[];
  isOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  addItem: (item: Omit<BagItem, "quantity">) => void;
  removeItem: (slug: string, size: ProductSize) => void;
  updateQuantity: (slug: string, size: ProductSize, delta: number) => void;
  clearBag: () => void;
  totalCount: number;
  subtotalInr: number;
  discountInr: number;
  shippingInr: number;
  totalInr: number;
  couponCode: string | null;
  couponMessage: string | null;
  couponBusy: boolean;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
}

const BagContext = createContext<BagContextValue | null>(null);
const STORAGE_KEY = "nohara_d2c_bag_v1";
const COUPON_STORAGE_KEY = "nohara_d2c_coupon_v1";
const BAG_EVENT = "nohara-bag-update";
const EMPTY_ITEMS: BagItem[] = [];

let cachedRaw: string | null = null;
let cachedParsed: BagItem[] = EMPTY_ITEMS;

function getBagSnapshot(): BagItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_ITEMS;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed) ? parsed : EMPTY_ITEMS;
    return cachedParsed;
  } catch {
    return EMPTY_ITEMS;
  }
}

function getServerBagSnapshot(): BagItem[] {
  return EMPTY_ITEMS;
}

function getCouponSnapshot(): string | null {
  try {
    return window.localStorage.getItem(COUPON_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerCouponSnapshot(): string | null {
  return null;
}

function subscribeBag(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(BAG_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(BAG_EVENT, callback);
  };
}

function writeCouponStorage(code: string | null) {
  try {
    if (code) {
      window.localStorage.setItem(COUPON_STORAGE_KEY, code);
    } else {
      window.localStorage.removeItem(COUPON_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new Event(BAG_EVENT));
}

function writeBag(next: BagItem[]) {
  try {
    const raw = JSON.stringify(next);
    cachedRaw = raw;
    cachedParsed = next;
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new Event(BAG_EVENT));
}

export function BagProvider({ children }: { children: React.ReactNode }) {
  const { products, settings, profile, trackEvent } = useStore();
  const rawItems = useSyncExternalStore(
    subscribeBag,
    getBagSnapshot,
    getServerBagSnapshot
  );
  const couponCode = useSyncExternalStore(
    subscribeBag,
    getCouponSnapshot,
    getServerCouponSnapshot
  );
  const [isOpen, setIsOpen] = useState(false);
  const [rawDiscountInr, setRawDiscountInr] = useState(0);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const syncedUserRef = useRef<string | null>(null);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.slug, p])),
    [products]
  );

  // Enrich items dynamically from live catalog prices
  const items = useMemo(
    () =>
      rawItems.map((it) => {
        const live = productMap.get(it.slug);
        const variant = live?.variants?.find((v) => v.size === it.size);
        const unitPrice =
          variant?.priceOverrideInr ?? live?.priceInr ?? it.priceInr ?? 1499;
        return {
          ...it,
          name: live?.name ?? it.name,
          image: live?.primaryImage ?? it.image,
          priceInr: unitPrice,
          priceLabel: formatInr(unitPrice),
        };
      }),
    [rawItems, productMap]
  );

  const subtotalInr = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + (item.priceInr ?? 1499) * item.quantity,
        0
      ),
    [items]
  );

  const syncBagToDb = useCallback(
    (nextItems: BagItem[]) => {
      if (!profile?.id) return;
      fetch("/api/account/bag", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: nextItems.map((i) => ({
            slug: i.slug,
            size: i.size,
            quantity: i.quantity,
          })),
        }),
      }).catch(() => {});
    },
    [profile?.id]
  );

  // Merge local bag with DB bag upon login
  useEffect(() => {
    if (!profile?.id) {
      syncedUserRef.current = null;
      return;
    }
    if (syncedUserRef.current === profile.id) return;
    syncedUserRef.current = profile.id;

    (async () => {
      try {
        const local = getBagSnapshot();
        const res = await fetch("/api/account/bag", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as {
          items?: Array<{ slug: string; size: ProductSize; quantity: number }>;
        };
        const remote = json.items || [];
        if (local.length > 0 && remote.length === 0) {
          syncBagToDb(local);
        } else if (remote.length > 0 && local.length === 0) {
          const hydrated: BagItem[] = remote
            .map((r) => {
              const p = productMap.get(r.slug);
              if (!p) return null;
              return {
                slug: p.slug,
                name: p.name,
                size: r.size,
                quantity: r.quantity,
                image: p.primaryImage,
                priceInr: p.priceInr,
                priceLabel: p.priceLabel,
              };
            })
            .filter(Boolean) as BagItem[];
          if (hydrated.length > 0) writeBag(hydrated);
        }
      } catch {
        // Keep local bag
      }
    })();
  }, [profile?.id, productMap, syncBagToDb]);

  const validateCouponAsync = useCallback(
    async (codeToTest: string, currentSubtotal: number) => {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: codeToTest,
          subtotalInr: currentSubtotal,
        }),
      });
      return (await res.json()) as {
        valid: boolean;
        code: string;
        discountInr: number;
        message: string;
      };
    },
    []
  );

  useEffect(() => {
    if (!couponCode || subtotalInr <= 0) return;
    let cancelled = false;
    validateCouponAsync(couponCode, subtotalInr)
      .then((data) => {
        if (cancelled) return;
        if (data.valid) {
          setRawDiscountInr(data.discountInr);
          setCouponMessage(data.message);
        } else {
          setRawDiscountInr(0);
          setCouponMessage(data.message);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [couponCode, subtotalInr, validateCouponAsync]);

  const applyCoupon = useCallback(
    async (rawCode: string) => {
      const cleaned = rawCode.trim().toUpperCase();
      if (!cleaned || subtotalInr <= 0) {
        return { ok: false, message: "Enter a valid coupon code." };
      }
      setCouponBusy(true);
      try {
        const data = await validateCouponAsync(cleaned, subtotalInr);
        if (data.valid) {
          writeCouponStorage(data.code);
          setRawDiscountInr(data.discountInr);
          setCouponMessage(data.message);
          trackEvent({
            eventType: "coupon_applied",
            metadata: { code: data.code, subtotalInr },
          });
          return { ok: true, message: data.message };
        }
        writeCouponStorage(null);
        setRawDiscountInr(0);
        setCouponMessage(data.message);
        return { ok: false, message: data.message };
      } catch {
        return { ok: false, message: "Could not validate coupon right now." };
      } finally {
        setCouponBusy(false);
      }
    },
    [validateCouponAsync, subtotalInr, trackEvent]
  );

  const removeCoupon = useCallback(() => {
    writeCouponStorage(null);
    setRawDiscountInr(0);
    setCouponMessage(null);
  }, []);

  const discountInr = couponCode && subtotalInr > 0 ? rawDiscountInr : 0;

  const openBag = useCallback(() => {
    void import("@/components/BagDrawer");
    setIsOpen(true);
  }, []);

  const closeBag = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(
    (incoming: Omit<BagItem, "quantity">) => {
      const current = getBagSnapshot();
      const idx = current.findIndex(
        (i) => i.slug === incoming.slug && i.size === incoming.size
      );
      let next: BagItem[];
      if (idx > -1) {
        next = [...current];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
      } else {
        next = [...current, { ...incoming, quantity: 1 }];
      }
      writeBag(next);
      syncBagToDb(next);
      trackEvent({
        eventType: "add_to_bag",
        productSlug: incoming.slug,
        metadata: { size: incoming.size },
      });
      void import("@/components/BagDrawer");
      setIsOpen(true);
    },
    [syncBagToDb, trackEvent]
  );

  const removeItem = useCallback(
    (slug: string, size: ProductSize) => {
      const current = getBagSnapshot();
      const next = current.filter((i) => !(i.slug === slug && i.size === size));
      writeBag(next);
      syncBagToDb(next);
    },
    [syncBagToDb]
  );

  const updateQuantity = useCallback(
    (slug: string, size: ProductSize, delta: number) => {
      const current = getBagSnapshot();
      const next = current
        .map((i) =>
          i.slug === slug && i.size === size
            ? { ...i, quantity: i.quantity + delta }
            : i
        )
        .filter((i) => i.quantity > 0);
      writeBag(next);
      syncBagToDb(next);
    },
    [syncBagToDb]
  );

  const clearBag = useCallback(() => {
    writeBag([]);
    syncBagToDb([]);
    removeCoupon();
  }, [syncBagToDb, removeCoupon]);

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );
  const discountedSubtotal = Math.max(0, subtotalInr - discountInr);
  const shippingInr =
    items.length === 0
      ? 0
      : discountedSubtotal >= settings.freeShippingThresholdInr
        ? 0
        : settings.shippingFeeInr;
  const totalInr = items.length === 0 ? 0 : discountedSubtotal + shippingInr;

  const value = useMemo<BagContextValue>(
    () => ({
      items,
      isOpen,
      openBag,
      closeBag,
      addItem,
      removeItem,
      updateQuantity,
      clearBag,
      totalCount,
      subtotalInr,
      discountInr,
      shippingInr,
      totalInr,
      couponCode,
      couponMessage,
      couponBusy,
      applyCoupon,
      removeCoupon,
    }),
    [
      items,
      isOpen,
      openBag,
      closeBag,
      addItem,
      removeItem,
      updateQuantity,
      clearBag,
      totalCount,
      subtotalInr,
      discountInr,
      shippingInr,
      totalInr,
      couponCode,
      couponMessage,
      couponBusy,
      applyCoupon,
      removeCoupon,
    ]
  );

  return (
    <BagContext.Provider value={value}>
      {children}
    </BagContext.Provider>
  );
}

export function useBag() {
  const ctx = useContext(BagContext);
  if (!ctx) {
    throw new Error("useBag must be used inside BagProvider");
  }
  return ctx;
}
