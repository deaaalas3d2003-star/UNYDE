"use client";

import { m, useReducedMotion, type Variants } from "motion/react";
import { DUR, EASE } from "@/lib/motion";

const variants: Variants = {
  hidden: { opacity: 0, y: 28 },
  shown: ({ delay, reduce }: { delay: number; reduce: boolean }) => ({
    opacity: 1,
    y: 0,
    transition: reduce ? { duration: 0 } : { delay, duration: DUR.slow, ease: EASE },
  }),
};

/** Fades and lifts its children into place the first time they scroll into view. */
export function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "section" | "header";
}) {
  const Comp = m[as];
  const reduce = useReducedMotion() ?? false;
  return (
    <Comp
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      custom={{ delay, reduce }}
    >
      {children}
    </Comp>
  );
}
