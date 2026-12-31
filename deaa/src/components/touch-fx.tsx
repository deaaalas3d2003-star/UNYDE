"use client";

import { useEffect } from "react";

type OrientationPermission = { requestPermission?: () => Promise<"granted" | "denied"> };

/**
 * Touch screens only, never with reduced motion.
 *
 * Haptics: a very short tick when a link or button is pressed, where the
 * browser allows it (Android browsers; iPhones do not let websites vibrate).
 *
 * Tilt: the home portrait and title lean as the phone tilts, through the
 * same --px / --py the mouse sets on desktop, and the background drifts
 * against them (--gx / --gy), so the layers part like depth. Android sends the sensor
 * events straight away; on iPhone the browser asks permission the first
 * time the portrait panel is tapped, and if the visitor declines nothing
 * changes.
 */
export function TouchFx() {
  useEffect(() => {
    const touch = window.matchMedia("(hover: none) and (pointer: coarse)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!touch.matches || reduce.matches) return;

    function onDown(e: PointerEvent) {
      if (e.pointerType !== "touch") return;
      const hit = (e.target as Element | null)?.closest?.("a, button");
      if (hit && "vibrate" in navigator) navigator.vibrate(8);
    }
    window.addEventListener("pointerdown", onDown, { passive: true });

    let frame = 0;
    let gx = 0;
    let gy = 0;
    function apply() {
      frame = 0;
      document.querySelectorAll<HTMLElement>(".home[data-fx], .notfound[data-fx], .backdrop").forEach((el) => {
        el.style.setProperty(el.classList.contains("backdrop") ? "--gx" : "--px", gx.toFixed(3));
        el.style.setProperty(el.classList.contains("backdrop") ? "--gy" : "--py", gy.toFixed(3));
      });
    }
    function onTilt(e: DeviceOrientationEvent) {
      if (e.gamma == null || e.beta == null) return;
      // Held upright the phone sits at about 45° of beta; ±25° of tilt is the full lean.
      gx = Math.max(-1, Math.min(1, e.gamma / 25));
      gy = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
      if (!frame) frame = requestAnimationFrame(apply);
    }

    const DOE = (window as unknown as { DeviceOrientationEvent?: OrientationPermission }).DeviceOrientationEvent;
    function listen() {
      window.addEventListener("deviceorientation", onTilt, { passive: true });
    }
    function onTap(e: Event) {
      if (!(e.target as Element | null)?.closest?.(".home__visual")) return;
      document.removeEventListener("click", onTap);
      DOE?.requestPermission?.()
        .catch(() => {});
    }
    // Android sends the events without asking; iPhone only after permission.
    listen();
    if (typeof DOE?.requestPermission === "function") document.addEventListener("click", onTap);

    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("deviceorientation", onTilt);
      document.removeEventListener("click", onTap);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
