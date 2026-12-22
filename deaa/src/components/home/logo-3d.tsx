"use client";

import { useEffect, useRef } from "react";
import { DeaaMark, LETTERS } from "../deaa-mark";

/**
 * The live metal "deaa" logo on the home page (src/lib/logo3d.ts, loaded
 * only here and only when it can run). Until then, and with reduced
 * motion, on light devices or without WebGL, the flat logo shows in its
 * place. Decoration only: hidden from screen readers.
 */
export function Logo3D({ scope = ".home", scatter = true }: { scope?: string; scatter?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-lite")) return;
    let alive = true;
    let stop: (() => void) | undefined;
    let burst: (() => void) | undefined;
    import("@/lib/logo3d").then(({ logo3d }) => {
      if (!alive) return;
      const fx = logo3d(cv, LETTERS, el.closest<HTMLElement>(scope), scatter);
      if (!fx) return;
      stop = fx.stop;
      burst = fx.burst;
      el.setAttribute("data-gl", "");
    });
    const onDown = () => burst?.();
    el.addEventListener("pointerdown", onDown);
    // A lighter device turns it off later (src/lib/perf.ts): go back to the flat logo.
    const onLite = () => {
      stop?.();
      stop = undefined;
      el.removeAttribute("data-gl");
    };
    addEventListener("deaa:lite", onLite);
    return () => {
      alive = false;
      el.removeEventListener("pointerdown", onDown);
      removeEventListener("deaa:lite", onLite);
      stop?.();
    };
  }, [scope, scatter]);

  return (
    <div className="logo3d" ref={box} aria-hidden="true">
      <DeaaMark className="logo3d__flat" />
      <canvas ref={canvas} className="logo3d__canvas" />
    </div>
  );
}
