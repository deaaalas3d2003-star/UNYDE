"use client";

import { useEffect } from "react";
import { imageColour, pageLight, type Rgb } from "@/lib/ambient";

/**
 * Tints the page with a work's light while it is open: its set colour
 * first, then the colour of its picture (`from`) once that has loaded.
 */
export function PageLight({ tint, from }: { tint: Rgb; from?: string }) {
  useEffect(() => {
    let alive = true;
    pageLight(tint);
    const img = from ? document.querySelector<HTMLImageElement>(from) : null;
    if (img)
      imageColour(img).then((c) => {
        if (alive && c) pageLight(c);
      });
    return () => {
      alive = false;
      pageLight(null);
    };
  }, [tint, from]);
  return null;
}
