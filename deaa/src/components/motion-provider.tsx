"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { DUR, EASE } from "@/lib/motion";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ ease: EASE, duration: DUR.slow }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
