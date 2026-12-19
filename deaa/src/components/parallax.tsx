"use client";

import { m, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

/** Moves its child slowly against the scroll direction. */
export function Parallax({ children, className, amount = 10 }: { children: React.ReactNode; className?: string; amount?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`-${amount}%`, `${amount}%`]);
  return (
    <div ref={ref} className={className}>
      <m.div className="about__figure-inner" style={{ y }}>
        {children}
      </m.div>
    </div>
  );
}
