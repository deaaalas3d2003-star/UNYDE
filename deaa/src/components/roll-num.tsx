"use client";

import { useLayoutEffect, useRef } from "react";

const KEY = "deaa-page";
const DIGITS = "0123456789".split("");

/**
 * A page number that rolls like the age odometer: arriving from page 02,
 * the "03" of this page turns over from 02 to 03. The last page seen is
 * kept for the visit. The final number is in the HTML (and in data-value),
 * so without script or with reduced motion it simply shows.
 */
export function RollNum({ value, width = 2 }: { value: number; width?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = String(value).padStart(width, "0");

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let from: string | null = null;
    try {
      from = sessionStorage.getItem(KEY);
      sessionStorage.setItem(KEY, text);
    } catch {
      /* private mode */
    }
    if (!from || from === text || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const strips = [...el.querySelectorAll<HTMLElement>(".rollnum__strip")];
    const prev = from.padStart(width, "0").slice(-width);
    // Start at the last page's digits without a transition, then roll to this page's.
    strips.forEach((s, i) => {
      s.style.transition = "none";
      s.style.transform = `translateY(${-Number(prev[i]) * 10}%)`;
    });
    void el.offsetWidth;
    const raf = requestAnimationFrame(() =>
      strips.forEach((s, i) => {
        s.style.transition = "";
        s.style.transform = `translateY(${-Number(text[i]) * 10}%)`;
      }),
    );
    return () => cancelAnimationFrame(raf);
  }, [text, width]);

  return (
    <span className="rollnum" ref={ref} data-value={text}>
      {text.split("").map((d, i) => (
        <span key={i} className="rollnum__col">
          <span className="rollnum__strip" style={{ transform: `translateY(${-Number(d) * 10}%)` }}>
            {DIGITS.map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}
