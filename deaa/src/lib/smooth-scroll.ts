/**
 * Smooth scrolling for the mouse wheel: the page glides to where the wheel
 * sends it and eases to a stop, instead of jumping a notch at a time.
 * Among the reels it then settles on the nearest film, so one always sits
 * in the middle of the screen.
 *
 * Only with a fine pointer that can hover (a mouse or trackpad), never
 * with reduced motion. Touch screens, keyboards, the scrollbar, links to
 * anchors and anything that scrolls by itself keep the browser's own
 * scrolling: the glide only ever follows the wheel and lets go the moment
 * something else moves the page. Plain DOM: the static preview reuses it.
 */

const EASE = 0.11;
const SETTLE_MS = 170;
/** How far (in screens) a film may be from the middle and still pull the page to it. */
const PULL = 0.34;

/** An element between the wheel and the page that can itself scroll that way. */
function innerScroller(from: EventTarget | null, dy: number) {
  let el = from instanceof Element ? from : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const s = getComputedStyle(el);
    if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight) {
      if ((dy < 0 && el.scrollTop > 0) || (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function smoothScroll() {
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (!fine.matches || reduce.matches) return null;
  const root = document.documentElement;
  root.setAttribute("data-smooth", "");

  let target = scrollY;
  let current = scrollY;
  let raf = 0;
  let settle = 0;
  let wheeled = 0;
  const max = () => root.scrollHeight - innerHeight;

  function frame() {
    current += (target - current) * EASE;
    if (Math.abs(target - current) < 0.5) current = target;
    scrollTo({ top: current, behavior: "instant" });
    raf = current !== target ? requestAnimationFrame(frame) : 0;
  }

  function go(to: number) {
    if (!raf) current = scrollY;
    target = Math.max(0, Math.min(max(), to));
    if (!raf) raf = requestAnimationFrame(frame);
  }

  /** Among the reels, come to rest on the nearest film. */
  function rest() {
    const vh = innerHeight;
    let best: number | null = null;
    document.querySelectorAll<HTMLElement>(".reel__screen").forEach((el) => {
      const r = el.getBoundingClientRect();
      const centre = scrollY + r.top + r.height / 2 - vh / 2;
      if (Math.abs(centre - target) < vh * PULL && (best === null || Math.abs(centre - target) < Math.abs(best - target))) {
        best = centre;
      }
    });
    if (best !== null) go(best);
  }

  function onWheel(e: WheelEvent) {
    if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (document.querySelector("dialog[open]") || innerScroller(e.target, e.deltaY)) return;
    e.preventDefault();
    wheeled = performance.now();
    const d = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    go((raf ? target : scrollY) + d);
    clearTimeout(settle);
    settle = window.setTimeout(rest, SETTLE_MS);
  }

  /**
   * Something else moved the page. Mid-glide, a small jump is the browser
   * keeping the content in place while something above it grows: carry
   * on from there. Anything else (keys, the scrollbar, a link, a script):
   * let go.
   */
  function onScroll() {
    const shift = scrollY - current;
    if (Math.abs(shift) <= 2) return;
    if (raf && performance.now() - wheeled < 400 && Math.abs(shift) < innerHeight / 2) {
      current += shift;
      target += shift;
      return;
    }
    cancelAnimationFrame(raf);
    raf = 0;
    clearTimeout(settle);
    target = current = scrollY;
  }

  addEventListener("wheel", onWheel, { passive: false });
  addEventListener("scroll", onScroll, { passive: true });
  return {
    stop() {
      removeEventListener("wheel", onWheel);
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      clearTimeout(settle);
      root.removeAttribute("data-smooth");
    },
  };
}
