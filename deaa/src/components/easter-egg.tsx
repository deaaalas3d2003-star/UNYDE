"use client";

import { useEffect } from "react";
import { toast } from "./toaster";

// D, E, A, A by key position, so it also works with an Arabic keyboard layout.
const CODE = ["KeyD", "KeyE", "KeyA", "KeyA"];

/**
 * A small secret: typing "deaa" anywhere (outside a form field) sends a
 * burst of silver stars from the middle of the screen, makes the home
 * title do a wave, and shows a thank-you note. With reduced motion only
 * the note appears.
 */
export function EasterEgg({ message }: { message: string }) {
  useEffect(() => {
    let typed: string[] = [];
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (t?.closest("input, textarea, select, [contenteditable='true']")) return;
      typed = [...typed, e.code].slice(-CODE.length);
      if (typed.join() !== CODE.join()) return;
      typed = [];
      celebrate();
      toast(message);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [message]);
  return null;
}

function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const root = document.documentElement;
  root.setAttribute("data-egg", "");
  window.setTimeout(() => root.removeAttribute("data-egg"), 1600);

  const layer = document.createElement("div");
  layer.className = "egg";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  const count = 28;
  for (let i = 0; i < count; i++) {
    const star = document.createElement("span");
    star.className = "egg__star";
    star.textContent = "✦";
    layer.append(star);
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const dist = 140 + Math.random() * 240;
    const size = 0.6 + Math.random() * 1.1;
    star.animate(
      [
        { transform: "translate(-50%, -50%) scale(0) rotate(0deg)", opacity: 1 },
        {
          transform: `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist}px)) scale(${size}) rotate(${Math.random() * 360}deg)`,
          opacity: 0,
        },
      ],
      { duration: 1100 + Math.random() * 700, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" },
    );
  }
  window.setTimeout(() => layer.remove(), 2000);
}
