/**
 * Smooth scrolling for the mouse wheel: the page glides to where the wheel
 * sends it and eases to a stop, instead of jumping a notch at a time. A
 * trackpad scrolls natively, as light as the browser makes it. At
 * the top or the bottom the page stretches a little further, like a
 * rubber band, and springs back.
 * Among the reels a turn of the wheel (or a swipe of the trackpad, however
 * long it coasts) or one arrow, Page or space key moves exactly one film,
 * as a swipe does on a phone.
 *
 * Only with a fine pointer that can hover (a mouse or trackpad), never
 * with reduced motion. Touch screens, keyboards, the scrollbar, links to
 * anchors and anything that scrolls by itself keep the browser's own
 * scrolling: the glide only ever follows the wheel and lets go the moment
 * something else moves the page. Plain DOM: the static preview reuses it.
 */

const EASE = 0.2;
/** One film to the next. */
const PAGE_MS = 720;
/** A wheel gesture (with its coasting) is over once the wheel has been still this long. */
const QUIET_MS = 220;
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
  let quietFrame = 0;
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
    const sel = root.hasAttribute("data-storysnap") ? ".path__stop" : ".reel__screen";
    document.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      const r = el.getBoundingClientRect();
      const centre = scrollY + r.top + r.height / 2 - vh / 2;
      if (Math.abs(centre - target) < vh * PULL && (best === null || Math.abs(centre - target) < Math.abs(best - target))) {
        best = centre;
      }
    });
    if (best !== null) go(best);
  }

  /* ---- The ends: a little stretch, then a spring back ---- */
  let over = 0;
  let spring = 0;
  const STRETCH = 90;
  function stretch(d: number) {
    const main = document.getElementById("main");
    if (!main) return;
    // Harder to pull the further it has gone.
    over = Math.max(-STRETCH, Math.min(STRETCH, over + d * 0.3 * (1 - Math.abs(over) / STRETCH)));
    main.style.transition = "translate 0.12s linear";
    main.style.translate = `0 ${(-over).toFixed(1)}px`;
    clearTimeout(spring);
    spring = window.setTimeout(() => {
      over = 0;
      main.style.transition = "translate 0.9s cubic-bezier(0.22, 1.4, 0.36, 1)";
      main.style.translate = "";
    }, 140);
  }

  /* ---- Among the reels: one film at a time ---- */
  let tween = 0;
  let locked = false;
  let quiet = 0;
  // The films (reels.ts) and the steps of the About story (story.ts) page the same way.
  const inReels = () => root.hasAttribute("data-reelsnap") || root.hasAttribute("data-storysnap");
  const pages = () => (root.hasAttribute("data-reelsnap") ? ".reel" : ".path__stop");

  /** Where the page goes for one film up (-1) or down (1), or out of the films past either end. */
  function pageTarget(dir: number) {
    const reels = [...document.querySelectorAll<HTMLElement>(pages())];
    if (!reels.length) return null;
    const vh = innerHeight;
    const centres = reels.map((el) => {
      const r = el.getBoundingClientRect();
      return scrollY + r.top + r.height / 2 - vh / 2;
    });
    let at = 0;
    centres.forEach((c, i) => {
      if (Math.abs(c - scrollY) < Math.abs(centres[at] - scrollY)) at = i;
    });
    // Coming into the films (a trackpad scrolls natively up to them), the
    // nearest one may still be ahead: land on it first, never skip it.
    if ((centres[at] - scrollY) * dir > 24) return centres[at];
    const next = at + dir;
    if (next >= 0 && next < reels.length) return centres[next];
    const edge = reels[dir > 0 ? reels.length - 1 : 0].getBoundingClientRect();
    return dir > 0 ? scrollY + edge.bottom : scrollY + edge.top - vh * 0.7;
  }

  function page(dir: number) {
    const to = pageTarget(dir);
    if (to === null) return false;
    cancelAnimationFrame(raf);
    raf = 0;
    cancelAnimationFrame(tween);
    clearTimeout(settle);
    const from = scrollY;
    const end = Math.max(0, Math.min(max(), to));
    let t0 = -1;
    const step = (now: number) => {
      if (t0 < 0) t0 = now;
      const k = Math.min(1, (now - t0) / PAGE_MS);
      // Quick to leave, slow to land, as a reel does.
      const e = 1 - Math.pow(1 - k, 4);
      target = current = from + (end - from) * e;
      scrollTo({ top: current, behavior: "instant" });
      tween = k < 1 ? requestAnimationFrame(step) : 0;
    };
    tween = requestAnimationFrame(step);
    return true;
  }

  function hold() {
    locked = true;
    clearTimeout(quiet);
    cancelAnimationFrame(quietFrame);
    quiet = window.setTimeout(function release() {
      if (tween) {
        quiet = window.setTimeout(release, 60);
        return;
      }
      // If the page stalled (a big picture decoding, say), the wheel events
      // from that moment are still queued behind this timer: let them in
      // first, so one long swipe is never read as two.
      quietFrame = requestAnimationFrame(() => {
        quiet = window.setTimeout(() => {
          if (performance.now() - wheeled >= QUIET_MS) locked = false;
          else hold();
        }, 0);
      });
    }, QUIET_MS);
  }

  function onKey(e: KeyboardEvent) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !inReels()) return;
    if (document.querySelector("dialog[open]")) return;
    const el = e.target as Element | null;
    const typing = el?.closest?.("input, textarea, select, [contenteditable]");
    const button = el?.closest?.("button, a, summary");
    let dir = 0;
    if (e.key === "ArrowDown" || e.key === "PageDown") dir = 1;
    else if (e.key === "ArrowUp" || e.key === "PageUp") dir = -1;
    else if (e.key === " " && !button) dir = e.shiftKey ? -1 : 1;
    if (!dir || typing) return;
    if (page(dir)) e.preventDefault();
  }

  function onWheel(e: WheelEvent) {
    if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (document.querySelector("dialog[open]") || innerScroller(e.target, e.deltaY)) return;
    wheeled = performance.now();
    if (locked || tween) {
      e.preventDefault();
      return hold();
    }
    if (inReels() && !raf && Math.abs(e.deltaY) > 1) {
      e.preventDefault();
      if (page(Math.sign(e.deltaY))) return hold();
    }
    // A trackpad (small, fine steps) already glides by itself: the browser
    // scrolls it, with nothing added on top, so it never feels heavy. Only
    // the notches of a mouse wheel are smoothed.
    const notch = e.deltaMode !== 0 || (Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY));
    if (!notch && !raf) return;
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (!raf && ((d < 0 && scrollY <= 0) || (d > 0 && scrollY >= max() - 1))) return stretch(d);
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
    if (tween) return;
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
  addEventListener("keydown", onKey);
  return {
    stop() {
      removeEventListener("wheel", onWheel);
      removeEventListener("keydown", onKey);
      cancelAnimationFrame(tween);
      clearTimeout(quiet);
      cancelAnimationFrame(quietFrame);
      clearTimeout(spring);
      document.getElementById("main")?.style.removeProperty("translate");
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      clearTimeout(settle);
      root.removeAttribute("data-smooth");
    },
  };
}
