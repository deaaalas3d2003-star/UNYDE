"use client";

import { useEffect } from "react";
import { smoothScroll } from "@/lib/smooth-scroll";

/** Mouse-wheel smooth scrolling for the whole site (see src/lib/smooth-scroll.ts). */
export function SmoothScroll() {
  useEffect(() => smoothScroll()?.stop, []);
  return null;
}
