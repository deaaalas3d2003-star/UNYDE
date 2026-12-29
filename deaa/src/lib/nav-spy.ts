/**
 * The one-page home: the bar lights the section on screen (Home, Work,
 * About, Contact) as you scroll, and its links glide to their section
 * instead of jumping. Plain DOM: the static preview reuses it.
 *
 * Without `onChange` it marks the bar itself (aria-current and the
 * marker's place); the React bar passes a callback and renders the mark.
 */
export type SpyKey = "home" | "work" | "about" | "contact";
const KEYS: SpyKey[] = ["home", "work", "about", "contact"];

export function navSpy(onChange?: (k: SpyKey) => void) {
  const sections = () =>
    KEYS.slice(1)
      .map((k) => [k, document.getElementById(k)] as const)
      .filter((e): e is readonly [SpyKey, HTMLElement] => !!e[1]);
  if (!sections().length) return { stop() {} };

  let current: SpyKey | null = null;
  let raf = 0;
  let glide = 0;

  function mark(k: SpyKey) {
    if (k === current) return;
    current = k;
    if (onChange) return onChange(k);
    const ul = document.querySelector<HTMLElement>(".dock__links");
    ul?.style.setProperty("--active", String(KEYS.indexOf(k)));
    ul?.setAttribute("data-active", k);
    document.querySelectorAll<HTMLElement>(".dock__link[data-key]").forEach((a) => {
      if (a.dataset.key === k) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
    // The capsule the bar shrinks to while the page scrolls names it too.
    const now = document.querySelector<HTMLElement>(".dock__now");
    const name = document.querySelector<HTMLElement>(`.dock__link[data-key="${k}"]`)?.textContent;
    if (now && name) now.textContent = name;
  }

  function check() {
    raf = 0;
    // The section whose top has passed the upper third of the screen.
    const line = innerHeight * 0.35;
    let k: SpyKey = "home";
    for (const [key, el] of sections()) if (el.getBoundingClientRect().top <= line) k = key;
    // At the very end the last section is the one on screen, however short.
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) k = sections().at(-1)![0];
    mark(k);
  }
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(check);
  };

  // A link to a section of this page glides there, and the address follows.
  function onClick(e: MouseEvent) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname) return;
    const el = url.hash ? document.getElementById(url.hash.slice(1)) : null;
    if (url.hash && !el) return;
    e.preventDefault();
    e.stopPropagation();
    // The bar is at the bottom: the section comes to rest just under the top of the screen (its scroll-margin).
    const aim = () => (el ? scrollY + el.getBoundingClientRect().top - (parseFloat(getComputedStyle(el).scrollMarginTop) || 16) : 0);
    const top = aim();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The bar stays while the page glides (bar-hide reads this), until the
    // page has stood still for a moment (however long the glide is).
    const root = document.documentElement;
    root.setAttribute("data-navglide", "");
    cancelAnimationFrame(glide);
    let y = -1;
    let still = 0;
    let tries = 0;
    const watch = () => {
      still = Math.abs(scrollY - y) < 0.5 ? still + 1 : 0;
      y = scrollY;
      if (still < 12) {
        glide = requestAnimationFrame(watch);
        return;
      }
      // What lies on the way can grow while the page glides past it (the
      // designs' row takes its full length as its prints load): once still,
      // finish the way to where the section is now.
      const now = Math.max(0, Math.min(aim(), document.documentElement.scrollHeight - innerHeight));
      if (Math.abs(now - scrollY) > 4 && tries++ < 3) {
        still = 0;
        scrollTo({ top: now, behavior: reduce ? "instant" : "smooth" });
        glide = requestAnimationFrame(watch);
      } else root.removeAttribute("data-navglide");
    };
    glide = requestAnimationFrame(watch);
    scrollTo({ top: Math.max(0, top), behavior: reduce ? "instant" : "smooth" });
    history.replaceState(history.state, "", url.hash ? url.pathname + url.hash : url.pathname);
    (a as HTMLElement).blur();
  }

  check();
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  // Capture: ahead of the router's own link handling.
  document.addEventListener("click", onClick, true);
  return {
    stop() {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      document.removeEventListener("click", onClick, true);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(glide);
      document.documentElement.removeAttribute("data-navglide");
    },
  };
}
