/**
 * The scenes of the Work page (src/components/stages.tsx): each comes up
 * once as it comes into view, the page takes the colour of the one in the
 * middle (scroll-light.ts), and every label is kept on screen: one that
 * would run past the edge goes to the other side of its dot, and if it
 * still does not fit, slides back in. Its zoom button opens the original
 * piece whole (poster-view.ts). As a scene passes, the figure lags behind
 * the page (depth), and its light leans as the phone tilts or the mouse
 * moves. Plain DOM: the static preview reuses it.
 */
import type { Rgb } from "./ambient";
import { openZoom } from "./poster-view";
import { refreshLight, scrollLight } from "./scroll-light";

export function stages(root: HTMLElement, tints: Rgb[]) {
  const scenes = [...root.querySelectorAll<HTMLElement>(".stage")];
  const light = scrollLight(
    scenes.map((s, i) => ({ el: s.querySelector<HTMLElement>(".stage__fig") ?? s, tint: tints[i] })),
    { reach: 0.55 },
  );
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.setAttribute("data-in", "");
        io.unobserve(e.target);
      }),
    { rootMargin: "0px 0px -18% 0px" },
  );
  scenes.forEach((s) => io.observe(s));

  const fit = () => {
    const edge = 8;
    const vw = document.documentElement.clientWidth;
    root.querySelectorAll<HTMLElement>(".stage__mark").forEach((m) => {
      m.dataset.side = m.dataset.home ??= m.dataset.side;
      m.style.removeProperty("--nudge");
      const out = (r: DOMRect) => Math.max(0, edge - r.left) || -Math.max(0, r.right - (vw - edge));
      let r = m.getBoundingClientRect();
      if (!out(r)) return;
      m.dataset.side = m.dataset.side === "left" ? "right" : "left";
      if (Math.abs(out(m.getBoundingClientRect())) > Math.abs(out(r))) m.dataset.side = m.dataset.home;
      r = m.getBoundingClientRect();
      const d = out(r);
      if (d) m.style.setProperty("--nudge", `${d}px`);
    });
  };
  fit();
  addEventListener("resize", fit);
  // "See the whole piece": the original, in the full-screen viewer.
  const onClick = (e: MouseEvent) => {
    const z = (e.target as Element).closest<HTMLButtonElement>("[data-zoom]");
    if (!z) return;
    e.stopPropagation();
    openZoom(z);
  };
  root.addEventListener("click", onClick);

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Depth: as a scene passes, its figure lags a little behind the page and
  // its name behind further still (--par: -1 above the middle .. 1 below).
  let frame = 0;
  const depth = () => {
    frame = 0;
    const vh = innerHeight;
    for (const s of scenes) {
      const r = s.getBoundingClientRect();
      if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) continue;
      const par = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
      s.style.setProperty("--par", par.toFixed(3));
    }
  };
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(depth);
  };
  if (!still) {
    depth();
    addEventListener("scroll", onScroll, { passive: true });
  }

  // The light from above leans as the phone is tilted (or follows the mouse
  // across the scenes): --lx / --ly from -1 to 1, eased.
  let lx = 0, ly = 0, tx = 0, ty = 0, lean = 0;
  const ease = () => {
    lx += (tx - lx) * 0.12;
    ly += (ty - ly) * 0.12;
    root.style.setProperty("--lx", lx.toFixed(3));
    root.style.setProperty("--ly", ly.toFixed(3));
    lean = Math.abs(tx - lx) + Math.abs(ty - ly) > 0.002 ? requestAnimationFrame(ease) : 0;
  };
  const aim = (x: number, y: number) => {
    tx = Math.max(-1, Math.min(1, x));
    ty = Math.max(-1, Math.min(1, y));
    if (!lean) lean = requestAnimationFrame(ease);
  };
  const onTilt = (e: DeviceOrientationEvent) => {
    if (e.gamma == null || e.beta == null) return;
    aim(e.gamma / 28, (e.beta - 45) / 35);
  };
  const onPoint = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    aim((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  };
  type Ask = { requestPermission?: () => Promise<string> };
  const ask = (window.DeviceOrientationEvent as unknown as Ask | undefined)?.requestPermission;
  // iPhone asks once, and only after a tap: the first tap on a scene.
  const onFirstTap = () => {
    root.removeEventListener("pointerup", onFirstTap);
    ask?.call(window.DeviceOrientationEvent)
      .then((r) => r === "granted" && addEventListener("deviceorientation", onTilt))
      .catch(() => {});
  };
  if (!still) {
    root.addEventListener("pointermove", onPoint);
    if (ask) root.addEventListener("pointerup", onFirstTap);
    else addEventListener("deviceorientation", onTilt);
  }
  document.fonts?.ready.then(fit);
  refreshLight();

  return {
    stop() {
      removeEventListener("resize", fit);
      root.removeEventListener("click", onClick);
      removeEventListener("scroll", onScroll);
      removeEventListener("deviceorientation", onTilt);
      root.removeEventListener("pointermove", onPoint);
      root.removeEventListener("pointerup", onFirstTap);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(lean);
      io.disconnect();
      light.stop();
    },
  };
}
