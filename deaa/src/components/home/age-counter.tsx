"use client";

import { animate, m, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef } from "react";

/**
 * Counts from 0 to the age once the number scrolls into view (on phones it
 * sits in the second panel): quick at first, then settling softly on the
 * last numbers, with the digits sharpening from a slight blur. If it is
 * already on screen at load (wide screens), it waits for the entrance
 * animation of the name. With reduced motion it shows the number at once.
 */
export function AgeCounter({ age, label, srLabel }: { age: number; label: string; srLabel: string }) {
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.8 });
  const mounted = useRef(0);
  const value = useMotionValue(0);
  const rounded = useTransform(value, (v) => String(Math.round(v)).padStart(2, "0"));
  const blur = useTransform(value, [0, age * 0.7, age], ["blur(6px)", "blur(2px)", "blur(0px)"]);
  const lift = useTransform(value, [0, age], [10, 0]);

  useEffect(() => {
    mounted.current = performance.now();
  }, []);

  useEffect(() => {
    if (reduce) {
      value.set(age);
      return;
    }
    if (!inView) return;
    // Seen right away: wait for the name to appear. Scrolled to later: start almost at once.
    const since = (performance.now() - mounted.current) / 1000;
    const delay = Math.max(0.25, 1.1 - since);
    const controls = animate(value, age, { duration: 2.2, delay, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [age, inView, reduce, value]);

  return (
    <span className="stat" ref={ref}>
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
