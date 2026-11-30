"use client";

import React from "react";
import { MotionConfig } from "framer-motion";
import { BagProvider } from "@/context/BagContext";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <BagProvider>{children}</BagProvider>
    </MotionConfig>
  );
}
