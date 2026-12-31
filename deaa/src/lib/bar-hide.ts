/**
 * The bar steps aside while the page moves: as soon as you scroll (either
 * way) it drops below the bottom of the screen, and when the scrolling
 * stops it springs back up (the spring is CSS, globals.css). It stays while
 * a link of the bar glides the page to its section, and while a key has put
 * the focus in it. With reduced motion it stays put. Plain DOM: the static
 * preview reuses it.
 */

/** How long the page must be still before the bar comes back. */
const REST_MS = 180;
/** A scroll shorter than this (a nudge, the address bar settling) leaves the bar. */
const NUDGE = 12;

export function barHide() {
  const html = document.documentElement;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return { stop() {} };
  let from = scrollY; // where the current scroll began
  let raf = 0;
  let rest = 0;

  const show = () => html.removeAttribute("data-barhide");
  const held = () => {
    const nav = document.querySelector(".sitenav");
    return html.hasAttribute("data-navglide") || !!nav?.contains(document.activeElement);
  };
  function check() {
    raf = 0;
    if (held()) {
      from = scrollY;
      show();
      return;
    }
    if (Math.abs(scrollY - from) > NUDGE) html.setAttribute("data-barhide", "");
  }
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(check);
    clearTimeout(rest);
    rest = window.setTimeout(() => {
      from = scrollY;
      show();
    }, REST_MS);
  };
  const onFocus = (e: FocusEvent) => {
    if ((e.target as Element | null)?.closest?.(".sitenav")) show();
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("focusin", onFocus);
  return {
    stop() {
      removeEventListener("scroll", onScroll);
      removeEventListener("focusin", onFocus);
      cancelAnimationFrame(raf);
      clearTimeout(rest);
      show();
    },
  };
}
