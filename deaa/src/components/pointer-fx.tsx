"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE = "a, button, [role='button'], label, summary, input, textarea, select";
/** What leans towards the mouse: anything marked, and every button-like link. */
export const MAGNET = "[data-magnet], .btn, .backlink, .reel__sound, .nextwork__go";

/** Where the ring becomes a lens: the films, the prints and the figures. */
const LENS = ".reel__screen, .poster__frame, .stage__fig, .pfilm__screen";
const LENS_D = 132;
const ZOOM = 1.8;

/** The picture under a lens: the film if it has a frame to show, else the image. */
function lensMedia(box: Element): HTMLVideoElement | HTMLImageElement | null {
  const v = box.querySelector("video");
  if (v && v.readyState >= 2 && (!v.paused || v.currentTime > 0)) return v;
  return box.querySelector("img");
}

/**
 * Draw the part of `media` under the screen point (x, y), magnified, into
 * the lens. Follows the element's object-fit (cover or contain).
 */
function drawLens(ctx: CanvasRenderingContext2D, media: HTMLVideoElement | HTMLImageElement, x: number, y: number) {
  const W = ctx.canvas.width;
  ctx.clearRect(0, 0, W, W);
  const iw = media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
  const ih = media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;
  if (!iw || !ih) return;
  const r = media.getBoundingClientRect();
  const fit = getComputedStyle(media).objectFit;
  const s = fit === "cover" ? Math.max(r.width / iw, r.height / ih) : fit === "contain" ? Math.min(r.width / iw, r.height / ih) : r.width / iw;
  const ox = r.left + (r.width - iw * s) / 2;
  const oy = r.top + (r.height - ih * s) / 2;
  // Source pixels per lens: the lens shows LENS_D / ZOOM screen pixels of the picture.
  const span = LENS_D / ZOOM / s;
  const sx = (x - ox) / s - span / 2;
  const sy = (y - oy) / s - span / 2;
  try {
    ctx.drawImage(media, sx, sy, span, span, 0, 0, W, W);
  } catch {
    /* a frame that cannot be drawn yet */
  }
}

/**
 * Mouse-driven light, depth, magnetism and a cursor ring. Only with a fine
 * pointer that can hover, and never with reduced motion.
 *
 * For every element marked data-fx it sets:
 *   --mx / --my  pointer position inside the element, in px (the glass light)
 *   --px / --py  position from the centre, -1 to 1 (the parallax)
 *   data-fx-on   while the pointer is over it
 * Elements marked data-magnet (and the buttons in MAGNET) lean towards the pointer when it is near
 * (--tx / --ty). The ring follows the pointer with a little lag, grows over
 * anything clickable and shows the element's data-cursor text, if any.
 * Over a film or a print the ring becomes a round glass lens that
 * magnifies what is under it (drawn from the same video or image, nothing
 * extra is downloaded). The system cursor stays visible: the ring is
 * decoration only.
 */
export function PointerFx() {
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const lensRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduce.matches) return;
    let frame = 0;
    let x = -100;
    let y = -100;
    let rx = -100;
    let ry = -100;
    let seen = false;
    let target: Element | null = null;
    let lensBox: Element | null = null;
    let lensLoop = 0;
    const lensCtx = lensRef.current?.getContext("2d") ?? null;
    if (lensRef.current) lensRef.current.width = lensRef.current.height = Math.round(LENS_D * Math.min(2, devicePixelRatio || 1));

    function lens() {
      lensLoop = 0;
      if (!lensBox || !lensCtx) return;
      const media = lensMedia(lensBox);
      if (media) drawLens(lensCtx, media, rx, ry);
      // A playing film keeps changing under a still mouse; a print is redrawn only when the mouse moves.
      if (media instanceof HTMLVideoElement && !media.paused) lensLoop = requestAnimationFrame(lens);
    }

    const backdrop = document.querySelector<HTMLElement>(".backdrop");
    function apply() {
      frame = 0;
      // The background is the farthest layer: it drifts a little against the mouse.
      backdrop?.style.setProperty("--gx", ((x / innerWidth) * 2 - 1).toFixed(3));
      backdrop?.style.setProperty("--gy", ((y / innerHeight) * 2 - 1).toFixed(3));
      document.querySelectorAll<HTMLElement>("[data-fx]").forEach((el) => {
        const r = el.getBoundingClientRect();
        const inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
        el.style.setProperty("--mx", `${x - r.left}px`);
        el.style.setProperty("--my", `${y - r.top}px`);
        const px = Math.max(-1, Math.min(1, ((x - r.left) / r.width) * 2 - 1));
        const py = Math.max(-1, Math.min(1, ((y - r.top) / r.height) * 2 - 1));
        el.style.setProperty("--px", px.toFixed(3));
        el.style.setProperty("--py", py.toFixed(3));
        el.toggleAttribute("data-fx-on", inside);
      });
      document.querySelectorAll<HTMLElement>(MAGNET).forEach((el) => {
        // Measure without the current lean, so the element does not chase itself.
        const r = el.getBoundingClientRect();
        const tx = parseFloat(el.style.getPropertyValue("--tx")) || 0;
        const ty = parseFloat(el.style.getPropertyValue("--ty")) || 0;
        const cx = r.left - tx + r.width / 2;
        const cy = r.top - ty + r.height / 2;
        const dx = x - cx;
        const dy = y - cy;
        const near = Math.abs(dx) < r.width / 2 + 24 && Math.abs(dy) < r.height / 2 + 24;
        el.style.setProperty("--tx", near ? `${(dx * 0.28).toFixed(1)}px` : "0px");
        el.style.setProperty("--ty", near ? `${(dy * 0.36).toFixed(1)}px` : "0px");
      });
    }

    // The ring eases towards the pointer on every frame while it is moving.
    let follow = 0;
    function chase() {
      rx += (x - rx) * 0.22;
      ry += (y - ry) * 0.22;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      if (lensBox && !lensLoop) lens();
      follow = Math.abs(x - rx) + Math.abs(y - ry) > 0.3 ? requestAnimationFrame(chase) : 0;
    }

    function onMove(e: PointerEvent) {
      x = e.clientX;
      y = e.clientY;
      if (!seen) {
        seen = true;
        rx = x;
        ry = y;
        ring.current?.setAttribute("data-on", "");
      }
      const hit = (e.target as Element | null)?.closest?.(INTERACTIVE) ?? null;
      if (hit !== target) {
        target = hit;
        const text = hit?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? "";
        ring.current?.toggleAttribute("data-hover", !!hit);
        ring.current?.toggleAttribute("data-label", !!text);
        if (label.current) label.current.textContent = text;
      }
      const box = document.documentElement.hasAttribute("data-lite") ? null : ((e.target as Element | null)?.closest?.(LENS) ?? null);
      if (box !== lensBox) {
        lensBox = box;
        ring.current?.toggleAttribute("data-lens", !!box);
        if (!box) {
          cancelAnimationFrame(lensLoop);
          lensLoop = 0;
        } else if (!lensLoop) lensLoop = requestAnimationFrame(lens);
      }
      if (!frame) frame = requestAnimationFrame(apply);
      if (!follow) follow = requestAnimationFrame(chase);
    }
    function onDown() {
      ring.current?.setAttribute("data-down", "");
    }
    function onUp() {
      ring.current?.removeAttribute("data-down");
    }
    function onLeave() {
      seen = false;
      lensBox = null;
      cancelAnimationFrame(lensLoop);
      lensLoop = 0;
      ring.current?.removeAttribute("data-lens");
      ring.current?.removeAttribute("data-on");
      document.querySelectorAll<HTMLElement>("[data-fx]").forEach((el) => {
        el.removeAttribute("data-fx-on");
        el.style.setProperty("--px", "0");
        el.style.setProperty("--py", "0");
      });
      document.querySelectorAll<HTMLElement>(MAGNET).forEach((el) => {
        el.style.setProperty("--tx", "0px");
        el.style.setProperty("--ty", "0px");
      });
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(follow);
      cancelAnimationFrame(lensLoop);
    };
  }, []);

  return (
    <div ref={ring} className="cursor" aria-hidden="true">
      <canvas ref={lensRef} className="cursor__lens" />
      <span ref={label} className="cursor__label" />
    </div>
  );
}
