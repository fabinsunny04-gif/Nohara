"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useBag } from "@/context/BagContext";

const LazyBagDrawer = dynamic(
  () => import("./BagDrawer").then((mod) => mod.BagDrawer),
  { ssr: false }
);

export function BagDrawerHost() {
  const { isOpen } = useBag();
  const [hasOpened, setHasOpened] = useState(false);

  if (isOpen && !hasOpened) {
    setHasOpened(true);
  }

  if (!hasOpened) return null;
  return <LazyBagDrawer />;
}
