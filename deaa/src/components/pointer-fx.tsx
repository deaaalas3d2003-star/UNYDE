"use client";

import { useEffect } from "react";

/** What leans towards the mouse: anything marked, and every button-like link. */
export const MAGNET = "[data-magnet], .btn, .backlink, .reel__sound, .nextwork__go";

/**
 * Mouse-driven light, depth and magnetism. Only with a fine
 * pointer that can hover, and never with reduced motion.
 *
 * For every element marked data-fx it sets:
 *   --mx / --my  pointer position inside the element, in px (the glass light)
 *   --px / --py  position from the centre, -1 to 1 (the parallax)
 *   data-fx-on   while the pointer is over it
 * Elements marked data-magnet (and the buttons in MAGNET) lean towards the pointer when it is near
 * (--tx / --ty). The mouse arrow stays as it is: no ring follows it.
 */
export function PointerFx() {
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduce.matches) return;
    let frame = 0;
    let x = -100;
    let y = -100;

    const backdrop = document.querySelector<HTMLElement>(".backdrop");
    function apply() {
      frame = 0;
      // The background is the farthest layer: it drifts a little against the mouse.
      backdrop?.style.setProperty("--gx", ((x / innerWidth) * 2 - 1).toFixed(3));
      backdrop?.style.setProperty("--gy", ((y / innerHeight) * 2 - 1).toFixed(3));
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
      document.querySelectorAll<HTMLElement>(MAGNET).forEach((el) => {
        // Measure without the current lean, so the element does not chase itself.
        const r = el.getBoundingClientRect();
        const tx = parseFloat(el.style.getPropertyValue("--tx")) || 0;
        const ty = parseFloat(el.style.getPropertyValue("--ty")) || 0;
        const cx = r.left - tx + r.width / 2;
        const cy = r.top - ty + r.height / 2;
        const dx = x - cx;
        const dy = y - cy;
        const near = Math.abs(dx) < r.width / 2 + 24 && Math.abs(dy) < r.height / 2 + 24;
        el.style.setProperty("--tx", near ? `${(dx * 0.28).toFixed(1)}px` : "0px");
        el.style.setProperty("--ty", near ? `${(dy * 0.36).toFixed(1)}px` : "0px");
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
      document.querySelectorAll<HTMLElement>(MAGNET).forEach((el) => {
        el.style.setProperty("--tx", "0px");
        el.style.setProperty("--ty", "0px");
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
