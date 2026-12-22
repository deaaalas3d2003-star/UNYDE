"use client";

import { useEffect, useRef } from "react";
import { DeaaMark, LETTERS } from "../deaa-mark";

/**
 * The live metal "deaa" logo on the home page (src/lib/logo3d.ts, loaded
 * only here and only when it can run). Until then, and with reduced
 * motion, on light devices or without WebGL, the flat logo shows in its
 * place. It stays whole: it no longer breaks into particles on scroll or
 * on a tap. Decoration only: hidden from screen readers.
 */
export function Logo3D({ scope = ".home" }: { scope?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-lite")) return;
    let alive = true;
    let stop: (() => void) | undefined;
    import("@/lib/logo3d").then(({ logo3d }) => {
      if (!alive) return;
      const fx = logo3d(cv, LETTERS, el.closest<HTMLElement>(scope), false);
      if (!fx) return;
      stop = fx.stop;
      el.setAttribute("data-gl", "");
    });
    // A lighter device turns it off later (src/lib/perf.ts): go back to the flat logo.
    const onLite = () => {
      stop?.();
      stop = undefined;
      el.removeAttribute("data-gl");
    };
    addEventListener("deaa:lite", onLite);
    return () => {
      alive = false;
      removeEventListener("deaa:lite", onLite);
      stop?.();
    };
  }, [scope]);

  return (
    <div className="logo3d" ref={box} aria-hidden="true">
      <DeaaMark className="logo3d__flat" />
      <canvas ref={canvas} className="logo3d__canvas" />
    </div>
  );
}
