"use client";

import { useEffect } from "react";

/**
 * Mouse-driven light and depth. For every element marked data-fx it sets:
 *   --mx / --my  pointer position inside the element, in px (the glass light)
 *   --px / --py  position from the centre, -1 to 1 (the parallax)
 *   data-fx-on   while the pointer is over it
 * Only with a fine pointer that can hover, and never with reduced motion.
 */
export function PointerFx() {
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduce.matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    function apply() {
      frame = 0;
      document.querySelectorAll<HTMLElement>("[data-fx]").forEach((el) => {
        const r = el.getBoundingClientRect();
        const inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
        el.style.setProperty("--mx", `${x - r.left}px`);
        el.style.setProperty("--my", `${y - r.top}px`);
        const px = Math.max(-1, Math.min(1, ((x - r.left) / r.width) * 2 - 1));
        const py = Math.max(-1, Math.min(1, ((y - r.top) / r.height) * 2 - 1));
        el.style.setProperty("--px", px.toFixed(3));
        el.style.setProperty("--py", py.toFixed(3));
        el.toggleAttribute("data-fx-on", inside);
      });
    }
    function onMove(e: PointerEvent) {
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(apply);
    }
    function onLeave() {
      document.querySelectorAll<HTMLElement>("[data-fx]").forEach((el) => {
        el.removeAttribute("data-fx-on");
        el.style.setProperty("--px", "0");
        el.style.setProperty("--py", "0");
      });
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
