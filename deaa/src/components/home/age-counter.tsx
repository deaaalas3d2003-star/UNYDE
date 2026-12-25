"use client";

import {
  animate,
  m,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useRef } from "react";

/** The reel for the digit at 10^p: its digit, plus the turn-over as everything below wraps. */
function place(v: number, p: number) {
  const step = 10 ** p;
  const below = v % step;
  return (Math.floor(v / step) % 10) + Math.max(0, below - (step - 1));
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

/**
 * One reel of an odometer: the digits 0–9 (and 0 again, for the wrap)
 * stacked in a column, moved by `pos` (0 shows the first 0, 10 the last).
 */
function Reel({ pos }: { pos: MotionValue<number> }) {
  const y = useTransform(pos, (p) => `${(-p / DIGITS.length) * 100}%`);
  return (
    <span className="odo">
      <m.span className="odo__strip" style={{ y }}>
        {DIGITS.map((d, i) => (
          <span key={i} className="odo__digit">
            {d}
          </span>
        ))}
      </m.span>
    </span>
  );
}

/**
 * A number as an odometer (any number of digits): each reel spins and the
 * one above it turns over as it wraps.
 *
 * The age as an odometer: the ones reel spins through 0–9 twice and settles
 * on 3 while the tens reel turns over at each wrap, from 00 to 23. It starts
 * once the number scrolls into view (on phones it sits in the second panel);
 * if it is on screen at load (wide screens), it waits for the name to appear.
 * With reduced motion it shows the number at once.
 */
export function AgeCounter({
  age,
  label,
  srLabel,
  unit,
}: {
  age: number;
  label: string;
  srLabel: string;
  /** A unit set small after the number (cm, kg). */
  unit?: string;
}) {
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLSpanElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const mounted = useRef(0);
  const value = useMotionValue(0);

  // Ones: continuous position inside 0–10. Each reel above steps over as the
  // ones below it wrap (…9 → …0).
  const places = Math.max(2, String(age).length);
  const p0 = useTransform(value, (v) => v % 10);
  const p1 = useTransform(value, (v) => place(v, 1));
  const p2 = useTransform(value, (v) => place(v, 2));
  const reels = [p2, p1, p0].slice(3 - places);
  const blur = useTransform(value, [0, age * 0.8, age], ["blur(3px)", "blur(1px)", "blur(0px)"]);

  // The settled whole number, for tests and anything that reads the DOM.
  useMotionValueEvent(value, "change", (v) => {
    num.current?.setAttribute("data-value", String(Math.round(v)).padStart(places, "0"));
  });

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
    const controls = animate(value, age, { duration: 2.6, delay, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [age, inView, reduce, value]);

  return (
    <span className="stat" ref={ref}>
      <span className="sr-only">{srLabel}</span>
      <span className="stat__label" aria-hidden="true">
        {label}
      </span>
      <m.span
        ref={num}
        className="stat__num latin"
        aria-hidden="true"
        data-value={"0".repeat(places)}
        style={{ filter: blur }}
      >
        {reels.map((r, i) => (
          <Reel key={i} pos={r} />
        ))}
      </m.span>
      {unit && (
        <span className="stat__unit" aria-hidden="true">
          {unit}
        </span>
      )}
    </span>
  );
}
