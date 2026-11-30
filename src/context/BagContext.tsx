"use client";

import React, { createContext, useContext, useState, useSyncExternalStore } from "react";
import type { ProductSize } from "@/data/catalog";

export interface BagItem {
  slug: string;
  name: string;
  size: ProductSize;
  quantity: number;
  image: string;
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
}

const BagContext = createContext<BagContextValue | null>(null);
const STORAGE_KEY = "nohara_d2c_bag_v1";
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

function subscribeBag(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(BAG_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(BAG_EVENT, callback);
  };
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
  const items = useSyncExternalStore(
    subscribeBag,
    getBagSnapshot,
    getServerBagSnapshot
  );
  const [isOpen, setIsOpen] = useState(false);

  const addItem = (incoming: Omit<BagItem, "quantity">) => {
    const current = getBagSnapshot();
    const idx = current.findIndex(
      (i) => i.slug === incoming.slug && i.size === incoming.size
    );
    if (idx > -1) {
      const next = [...current];
      next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
      writeBag(next);
    } else {
      writeBag([...current, { ...incoming, quantity: 1 }]);
    }
    setIsOpen(true);
  };

  const removeItem = (slug: string, size: ProductSize) => {
    const current = getBagSnapshot();
    writeBag(current.filter((i) => !(i.slug === slug && i.size === size)));
  };

  const updateQuantity = (slug: string, size: ProductSize, delta: number) => {
    const current = getBagSnapshot();
    writeBag(
      current
        .map((i) =>
          i.slug === slug && i.size === size
            ? { ...i, quantity: i.quantity + delta }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const clearBag = () => writeBag([]);

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <BagContext.Provider
      value={{
        items,
        isOpen,
        openBag: () => setIsOpen(true),
        closeBag: () => setIsOpen(false),
        addItem,
        removeItem,
        updateQuantity,
        clearBag,
        totalCount,
      }}
    >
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
