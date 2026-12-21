"use client";

import { useEffect } from "react";
import { pageLight } from "@/lib/ambient";
import { burnOnArrival, type Rgb } from "@/lib/film-burn";

/** Burns the film once when the page opens. */
export function FilmBurnOnArrival({ tint }: { tint?: Rgb }) {
  useEffect(() => {
    burnOnArrival({ tint });
  }, [tint]);
  return null;
}

/** Tints the page with a work's light while it is open. */
export function PageLight({ tint }: { tint: Rgb }) {
  useEffect(() => {
    pageLight(tint);
    return () => pageLight(null);
  }, [tint]);
  return null;
}
