"use client";

import { useEffect } from "react";
import { pageLight, type Rgb } from "@/lib/ambient";

/** Tints the page with a work's light while it is open. */
export function PageLight({ tint }: { tint: Rgb }) {
  useEffect(() => {
    pageLight(tint);
    return () => pageLight(null);
  }, [tint]);
  return null;
}
