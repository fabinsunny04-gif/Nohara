"use client";

import React from "react";
import { StoreProvider } from "@/context/StoreContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { BagProvider } from "@/context/BagContext";
import type {
  NoharaProduct,
  SizeGuideRow,
  StoreSettings,
  UserProfile,
} from "@/lib/types";

export function Providers({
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
  return (
    <StoreProvider
      initialProducts={initialProducts}
      initialSettings={initialSettings}
      initialSizeGuide={initialSizeGuide}
      initialProfile={initialProfile}
    >
      <WishlistProvider>
        <BagProvider>{children}</BagProvider>
      </WishlistProvider>
    </StoreProvider>
  );
}
