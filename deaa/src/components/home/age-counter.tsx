"use client";

import { animate, m, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect } from "react";

/**
 * Counts from 0 to the age: quick at first, then settling softly on the
 * last numbers, with the digits sharpening from a slight blur. With
 * reduced motion it shows the number at once.
 */
export function AgeCounter({ age, label, srLabel, delay = 1.1 }: { age: number; label: string; srLabel: string; delay?: number }) {
  const reduce = useReducedMotion() ?? false;
  const value = useMotionValue(0);
  const rounded = useTransform(value, (v) => String(Math.round(v)).padStart(2, "0"));
  const blur = useTransform(value, [0, age * 0.7, age], ["blur(6px)", "blur(2px)", "blur(0px)"]);
  const lift = useTransform(value, [0, age], [10, 0]);

  useEffect(() => {
    if (reduce) {
      value.set(age);
      return;
    }
    const controls = animate(value, age, { duration: 2.2, delay, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [age, delay, reduce, value]);

  return (
    <span className="stat">
      <span className="sr-only">{srLabel}</span>
      <span className="stat__label" aria-hidden="true">
        {label}
      </span>
      <m.span className="stat__num latin" aria-hidden="true" style={{ filter: blur, y: lift }}>
        {rounded}
      </m.span>
    </span>
  );
}
