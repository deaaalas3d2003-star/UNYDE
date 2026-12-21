/**
 * The About page's path, told as a story: the section holds the screen
 * while you scroll, and each step takes the stage in turn (big number,
 * title, its own light); the one before slides away. Same list, same
 * order for screen readers: only which step is shown changes. Without
 * scripting or with reduced motion it stays the plain list.
 * Plain DOM: the static preview reuses it.
 */
export function story(section: HTMLElement | null) {
  if (!section || matchMedia("(prefers-reduced-motion: reduce)").matches) return { stop() {} };
  const wrap = section.querySelector<HTMLElement>(".path__story");
  const steps = [...section.querySelectorAll<HTMLElement>(".path__item")];
  const dots = [...section.querySelectorAll<HTMLElement>(".path__rail span")];
  if (!wrap || steps.length < 2) return { stop() {} };

  section.setAttribute("data-story", "");
  section.style.setProperty("--n", String(steps.length));
  let raf = 0;
  let on = -1;

  function measure() {
    raf = 0;
    const r = wrap!.getBoundingClientRect();
    const span = r.height - innerHeight;
    const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
    const k = Math.min(steps.length - 1, Math.floor(p * steps.length * 0.999));
    section!.style.setProperty("--sp", p.toFixed(4));
    if (k === on) return;
    on = k;
    steps.forEach((s, i) => {
      s.toggleAttribute("data-on", i === k);
      s.toggleAttribute("data-past", i < k);
    });
    dots.forEach((d, i) => d.toggleAttribute("data-on", i <= k));
  }
  const ask = () => {
    if (!raf) raf = requestAnimationFrame(measure);
  };
  measure();
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  return {
    stop() {
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
      cancelAnimationFrame(raf);
      section.removeAttribute("data-story");
      steps.forEach((s) => (s.removeAttribute("data-on"), s.removeAttribute("data-past")));
    },
  };
}
