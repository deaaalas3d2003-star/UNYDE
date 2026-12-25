/**
 * The figures on the home page (src/components/home/home-works.tsx): each
 * comes up once as it comes into view, and the page takes the colour of the
 * one nearest the middle (scroll-light.ts) or of the one under the mouse.
 * Plain DOM: the static preview reuses it.
 */
import { pageLight, type Rgb } from "./ambient";
import { refreshLight, scrollLight } from "./scroll-light";

export function homeWorks(root: HTMLElement, tints: Rgb[]) {
  const items = [...root.querySelectorAll<HTMLElement>(".hwork")];
  const wide = matchMedia("(min-width: 810px)");
  const light = scrollLight(
    items.map((el, i) => ({ el: el.querySelector<HTMLElement>(".hwork__fig") ?? el, tint: tints[i] })),
    { reach: 0.6, across: true },
  );
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.setAttribute("data-in", "");
        io.unobserve(e.target);
      }),
    { rootMargin: "0px 0px -12% 0px" },
  );
  items.forEach((el) => io.observe(el));
  // Over a figure (a mouse, on wide screens) the page takes its colour at once.
  // It holds while the mouse stays there, even as the page scrolls under it
  // (this runs after the scroll light has worked its colour out).
  let hot = -1;
  let frame = 0;
  const hold = () => {
    frame = 0;
    if (hot >= 0) pageLight(tints[hot], 1);
  };
  const onScroll = () => {
    if (hot >= 0 && !frame) frame = requestAnimationFrame(() => (frame = requestAnimationFrame(hold)));
  };
  addEventListener("scroll", onScroll, { passive: true });
  const enter = (i: number) => (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || !wide.matches) return;
    hot = i;
    pageLight(tints[i], 1);
  };
  const leave = () => {
    hot = -1;
    refreshLight();
  };
  const handlers = items.map((el, i) => {
    const h = enter(i);
    el.addEventListener("pointerenter", h);
    el.addEventListener("pointerleave", leave);
    return h;
  });
  refreshLight();
  return {
    stop() {
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      io.disconnect();
      light.stop();
      items.forEach((el, i) => {
        el.removeEventListener("pointerenter", handlers[i]);
        el.removeEventListener("pointerleave", leave);
      });
    },
  };
}
