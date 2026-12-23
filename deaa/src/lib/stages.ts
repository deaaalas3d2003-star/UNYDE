/**
 * The scenes of the Work page (src/components/stages.tsx): each comes up
 * once as it comes into view, the page takes the colour of the one in the
 * middle (scroll-light.ts), and every label is kept on screen: one that
 * would run past the edge goes to the other side of its dot, and if it
 * still does not fit, slides back in. Its zoom button opens the original
 * piece whole (poster-view.ts). Plain DOM: the static preview reuses it.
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
  document.fonts?.ready.then(fit);
  refreshLight();

  return {
    stop() {
      removeEventListener("resize", fit);
      root.removeEventListener("click", onClick);
      io.disconnect();
      light.stop();
    },
  };
}
