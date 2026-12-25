"use client";

import { useEffect, useRef } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#%&*+=/.";

/**
 * Text that "decodes" when its link or button is hovered or focused: the
 * letters turn into random glyphs and settle back from start to end in
 * about half a second. Screen readers always get the plain text, and with
 * reduced motion or on touch screens nothing moves.
 */
export function ScrambleText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const host = el?.closest<HTMLElement>("a, button");
    if (!el || !host) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let frame = 0;

    function run() {
      if (!el || reduce.matches || !fine.matches || frame) return;
      const start = performance.now();
      const duration = 520;
      el.style.minInlineSize = `${el.getBoundingClientRect().width}px`;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const settled = Math.floor(t * text.length);
        let out = "";
        for (let i = 0; i < text.length; i++) {
          const c = text[i];
          out += i < settled || c === " " ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        el.textContent = out;
        if (t < 1) frame = requestAnimationFrame(tick);
        else {
          frame = 0;
          el.textContent = text;
          el.style.minInlineSize = "";
        }
      };
      frame = requestAnimationFrame(tick);
    }

    host.addEventListener("pointerenter", run);
    host.addEventListener("focus", run);
    return () => {
      host.removeEventListener("pointerenter", run);
      host.removeEventListener("focus", run);
      cancelAnimationFrame(frame);
      el.textContent = text;
    };
  }, [text]);

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span ref={ref} className="scramble" aria-hidden="true">
        {text}
      </span>
    </span>
  );
}
