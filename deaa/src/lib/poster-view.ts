/**
 * The posters, two ways and up close.
 *
 * - A switch above them: the sliding row (src/lib/hscroll.ts), or a large
 *   grid that simply scrolls, where each print is shown big. The choice is
 *   kept for the visit.
 * - A magnifier on every print opens it full screen at its original
 *   resolution: pinch (or the mouse wheel) to zoom up to 5×, drag to look
 *   around, double-tap to zoom in on a spot and back out. Esc or ✕ closes
 *   it and gives the focus back to the magnifier.
 *
 * Plain DOM, so the static preview reuses it. The markup (the switch and
 * the magnifiers) comes from poster-grid.tsx.
 */
const KEY = "deaa-posters";
const MAX = 5;

export function posterView(section: HTMLElement, row: { start(): void; stop(): void }) {
  const box = section.querySelector<HTMLElement>(".hscroll");
  const buttons = [...section.querySelectorAll<HTMLButtonElement>("[data-view]")];
  if (!box) return { stop() {} };

  function setMode(grid: boolean, keep = true) {
    if (grid) {
      row.stop();
      box!.setAttribute("data-grid", "");
    } else {
      box!.removeAttribute("data-grid");
      row.start();
    }
    for (const b of buttons) b.setAttribute("aria-pressed", String((b.dataset.view === "grid") === grid));
    if (keep)
      try {
        sessionStorage.setItem(KEY, grid ? "grid" : "row");
      } catch {}
  }

  let saved: string | null = null;
  try {
    saved = sessionStorage.getItem(KEY);
  } catch {}
  // With no switch on the page (the home page), always the sliding row.
  setMode(buttons.length > 0 && saved === "grid", false);

  const onClick = (e: MouseEvent) => {
    const t = e.target as Element;
    const v = t.closest<HTMLButtonElement>("[data-view]");
    if (v) {
      const grid = v.dataset.view === "grid";
      if (grid !== box.hasAttribute("data-grid")) {
        // Keep the section's top where it is while the layout changes under it.
        const top = section.getBoundingClientRect().top;
        setMode(grid);
        const now = section.getBoundingClientRect().top;
        if (Math.abs(now - top) > 1) scrollBy(0, now - top);
      }
      return;
    }
    const z = t.closest<HTMLButtonElement>("[data-zoom]");
    if (z) openZoom(z);
  };
  section.addEventListener("click", onClick);

  return {
    stop() {
      section.removeEventListener("click", onClick);
      box.removeAttribute("data-grid");
    },
  };
}

/** Full-screen viewer for one print, with pinch, drag, wheel and double-tap zoom. */
export function openZoom(from: HTMLButtonElement) {
  const d = from.dataset;
  const html = document.documentElement;
  const prevOverflow = html.style.overflow;
  html.style.overflow = "hidden";

  const root = document.createElement("div");
  root.className = "zoomer";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", d.title ?? "");
  root.innerHTML = `
    <div class="zoomer__stage"><img class="zoomer__img" alt="" draggable="false"></div>
    <div class="zoomer__bar">
      <span class="zoomer__title"></span>
      <a class="zoomer__open btn"></a>
      <button type="button" class="icon-btn zoomer__close">
        <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
    </div>
    <p class="zoomer__hint"></p>`;
  const stage = root.querySelector<HTMLElement>(".zoomer__stage")!;
  const img = root.querySelector<HTMLImageElement>(".zoomer__img")!;
  const link = root.querySelector<HTMLAnchorElement>(".zoomer__open")!;
  const close = root.querySelector<HTMLButtonElement>(".zoomer__close")!;
  img.src = d.zoom ?? "";
  img.alt = d.alt ?? "";
  root.querySelector(".zoomer__title")!.textContent = d.title ?? "";
  link.href = d.href ?? "#";
  link.textContent = d.open ?? "";
  close.setAttribute("aria-label", d.close ?? "Close");
  root.querySelector(".zoomer__hint")!.textContent = d.hint ?? "";
  document.body.appendChild(root);
  requestAnimationFrame(() => root.setAttribute("data-open", ""));
  close.focus();

  // ---- zoom state: the picture fills the stage at s = 1; origin top-left.
  let s = 1;
  let tx = 0;
  let ty = 0;
  const pts = new Map<number, { x: number; y: number }>();
  let pinch: { s: number; tx: number; ty: number; d: number; mx: number; my: number } | null = null;
  let moved = 0;
  let lastTap = { t: 0, x: 0, y: 0 };

  function clamp() {
    s = Math.min(MAX, Math.max(1, s));
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    tx = Math.min(0, Math.max(W - W * s, tx));
    ty = Math.min(0, Math.max(H - H * s, ty));
  }
  function apply(smooth = false) {
    clamp();
    img.style.transition = smooth ? "transform 0.32s cubic-bezier(0.2, 0.7, 0.2, 1)" : "none";
    img.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
    root.toggleAttribute("data-zoomed", s > 1.01);
  }
  /** Zoom to `to`, keeping the stage point (px, py) still. */
  function zoomAt(to: number, px: number, py: number, smooth = false) {
    const k = Math.min(MAX, Math.max(1, to)) / s;
    tx = px - (px - tx) * k;
    ty = py - (py - ty) * k;
    s *= k;
    apply(smooth);
  }
  const local = (e: { clientX: number; clientY: number }) => {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  function down(e: PointerEvent) {
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, local(e));
    moved = 0;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { s, tx, ty, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    }
  }
  function move(e: PointerEvent) {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const q = local(e);
    moved += Math.abs(q.x - p.x) + Math.abs(q.y - p.y);
    pts.set(e.pointerId, q);
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const to = Math.min(MAX, Math.max(1, (pinch.s * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d));
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      s = to;
      tx = mx - ((pinch.mx - pinch.tx) * to) / pinch.s;
      ty = my - ((pinch.my - pinch.ty) * to) / pinch.s;
      apply();
    } else if (s > 1) {
      tx += q.x - p.x;
      ty += q.y - p.y;
      apply();
    }
  }
  function up(e: PointerEvent) {
    const p = pts.get(e.pointerId);
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (!p || pts.size > 0 || moved > 12) return;
    // A tap: two in quick succession zoom in on the spot, or back out.
    const now = performance.now();
    if (now - lastTap.t < 320 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 40) {
      if (s > 1.01) {
        s = 1;
        tx = 0;
        ty = 0;
        apply(true);
      } else zoomAt(2.5, p.x, p.y, true);
      lastTap = { t: 0, x: 0, y: 0 };
    } else lastTap = { t: now, x: p.x, y: p.y };
  }
  function wheel(e: WheelEvent) {
    e.preventDefault();
    const p = local(e);
    zoomAt(s * Math.exp(-e.deltaY * 0.0022), p.x, p.y);
  }
  function key(e: KeyboardEvent) {
    if (e.key === "Escape") shut();
    if (e.key === "Tab") {
      // Keep the focus inside the viewer.
      const f = [link, close];
      const i = f.indexOf(document.activeElement as HTMLAnchorElement & HTMLButtonElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && i === f.length - 1) {
        e.preventDefault();
        f[0].focus();
      }
    }
    if (e.key === "+" || e.key === "=") zoomAt(s * 1.5, stage.clientWidth / 2, stage.clientHeight / 2, true);
    if (e.key === "-") zoomAt(s / 1.5, stage.clientWidth / 2, stage.clientHeight / 2, true);
  }
  const onResize = () => apply();

  stage.addEventListener("pointerdown", down);
  stage.addEventListener("pointermove", move);
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  stage.addEventListener("wheel", wheel, { passive: false });
  addEventListener("keydown", key);
  addEventListener("resize", onResize);
  close.addEventListener("click", shut);
  link.addEventListener("click", shut);

  function shut() {
    stage.removeEventListener("pointerdown", down);
    stage.removeEventListener("pointermove", move);
    stage.removeEventListener("pointerup", up);
    stage.removeEventListener("pointercancel", up);
    stage.removeEventListener("wheel", wheel);
    removeEventListener("keydown", key);
    removeEventListener("resize", onResize);
    html.style.overflow = prevOverflow;
    root.removeAttribute("data-open");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => root.remove(), reduce ? 0 : 260);
    if (from.isConnected) from.focus({ preventScroll: true });
  }
}
