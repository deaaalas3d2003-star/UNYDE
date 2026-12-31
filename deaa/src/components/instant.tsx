"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Pages are ready before they are asked for. Next.js prefetches links as
 * they come into view, but the phone menu's links are hidden until it
 * opens, so nothing was ready there. Here, once the page is quiet, the
 * four main pages of this language are fetched in the background; and
 * any link on this site starts loading the moment a finger touches it or
 * the mouse rests on it, while the visitor is still deciding. Skipped on
 * Data Saver, where only the touch / hover part runs.
 */
export function Instant() {
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    const lang = path.split("/")[1] || "en";
    const save = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    let timer = 0;
    if (!save) {
      const run = () => ["", "/about", "/work", "/contact"].forEach((r) => router.prefetch(`/${lang}${r}`));
      // After the page has settled, so it never competes with what is on screen.
      timer = window.setTimeout(() => (typeof requestIdleCallback === "function" ? requestIdleCallback(run) : run()), 1200);
    }
    const seen = new Set<string>();
    const warm = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href^='/']");
      const href = a?.getAttribute("href");
      if (!href || seen.has(href) || a?.target === "_blank") return;
      seen.add(href);
      router.prefetch(href);
    };
    addEventListener("touchstart", warm, { passive: true, capture: true });
    addEventListener("pointerover", warm, { passive: true });
    addEventListener("focusin", warm);
    return () => {
      clearTimeout(timer);
      removeEventListener("touchstart", warm, { capture: true });
      removeEventListener("pointerover", warm);
      removeEventListener("focusin", warm);
    };
  }, [router, path]);

  return null;
}
