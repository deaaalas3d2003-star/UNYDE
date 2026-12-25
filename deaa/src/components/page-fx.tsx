"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { barHide } from "@/lib/bar-hide";
import { fitTitles } from "@/lib/fit";

/** Per page: phone titles that fill the line, and the bar that steps aside while you scroll down. */
export function PageFx() {
  const path = usePathname();
  useEffect(() => {
    const fit = fitTitles();
    return () => fit.stop();
  }, [path]);
  useEffect(() => {
    const bar = barHide();
    return () => bar.stop();
  }, []);
  return null;
}
