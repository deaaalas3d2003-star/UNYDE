/**
 * The Path: the station nearest the middle of the screen stands forward,
 * a glass card lifting out of the list (data-lift), as the page scrolls.
 * With a mouse, the one under it stands forward instead (CSS :hover).
 * Off with reduced motion. Plain DOM: the static preview reuses it.
 */
export function pathLift() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return { stop() {} };
  let raf = 0;
  let lifted: Element | null = null;

  function update() {
    raf = 0;
    const vh = innerHeight;
    let best: Element | null = null;
    let dist = vh * 0.3;
    for (const list of document.querySelectorAll(".path__list")) {
      const r = list.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      for (const it of list.children) {
        const b = it.getBoundingClientRect();
        const d = Math.abs(b.top + b.height / 2 - vh / 2);
        if (d < dist) {
          dist = d;
          best = it;
        }
      }
    }
    if (best === lifted) return;
    lifted?.removeAttribute("data-lift");
    best?.setAttribute("data-lift", "");
    lifted = best;
  }

  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  // A new page (client navigation) brings a new list.
  const mo = new MutationObserver(onScroll);
  mo.observe(document.body, { childList: true, subtree: true });
  update();
  return {
    stop() {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      mo.disconnect();
      cancelAnimationFrame(raf);
      lifted?.removeAttribute("data-lift");
    },
  };
}
