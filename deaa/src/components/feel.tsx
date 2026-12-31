"use client";

import { useEffect } from "react";
import { press } from "@/lib/press";
import { play } from "@/lib/sound";

/**
 * Mounts press.ts and the interface sounds (sound.ts) for the whole site:
 * a link to another page breathes with the press itself (and so do the
 * browser's back and forward); every other press clicks.
 */
export function Feel() {
  useEffect(() => {
    const p = press();
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element | null;
      const a = t?.closest?.<HTMLAnchorElement>("a[href^='/']");
      if (a && a.target !== "_blank" && new URL(a.href).pathname !== location.pathname) play("whoosh");
      else if (t?.closest?.("a, button, [role='button'], summary")) play("click");
    };
    const onPop = () => play("whoosh");
    const onReel = () => play("tick");
    document.addEventListener("click", onClick, true);
    addEventListener("popstate", onPop);
    addEventListener("deaa:reel", onReel);
    return () => {
      p.stop();
      document.removeEventListener("click", onClick, true);
      removeEventListener("popstate", onPop);
      removeEventListener("deaa:reel", onReel);
    };
  }, []);

  return null;
}
