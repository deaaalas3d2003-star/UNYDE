/**
 * The About page's path, told as a story: the section holds the screen
 * while you scroll, and each step takes the stage in turn (big number,
 * title, its own light); the one before slides away. Same list, same
 * order for screen readers: only which step is shown changes. Without
 * scripting or with reduced motion it stays the plain list.
 *
 * One swipe, one step: each step has a resting place (a .path__stop, one
 * screen tall, where the page's own snapping stops: globals.css). A quick
 * flick or a drag past a fraction of the screen goes on to exactly the
 * next step (or back), however far the finger threw the page; a slow,
 * short drag goes back. With a mouse, smooth-scroll.ts moves one step
 * per turn of the wheel the same way.
 * Plain DOM: the static preview reuses it.
 */
export function story(section: HTMLElement | null) {
  if (!section || matchMedia("(prefers-reduced-motion: reduce)").matches) return { stop() {} };
  const wrap = section.querySelector<HTMLElement>(".path__story");
  const steps = [...section.querySelectorAll<HTMLElement>(".path__item")];
  const stops = [...section.querySelectorAll<HTMLElement>(".path__stop")];
  const dots = [...section.querySelectorAll<HTMLElement>(".path__rail span")];
  if (!wrap || steps.length < 2) return { stop() {} };

  const html = document.documentElement;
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
    // While the stage holds the screen, the page rests on the steps only.
    html.toggleAttribute("data-storysnap", r.top < innerHeight / 2 && r.bottom > innerHeight / 2);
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

  /* ---- Touch: exactly one step per swipe ---- */
  const top = (el: Element) => el.getBoundingClientRect().top + scrollY;
  let startY = 0;
  let from = -1;
  let moves: { y: number; t: number }[] = [];
  const nearest = () => {
    let at = 0;
    stops.forEach((s, i) => {
      if (Math.abs(top(s) - scrollY) < Math.abs(top(stops[at]) - scrollY)) at = i;
    });
    return at;
  };
  const onTouchStart = (e: TouchEvent) => {
    if (e.touches.length !== 1 || !html.hasAttribute("data-storysnap") || !stops.length) {
      from = -1;
      return;
    }
    startY = e.touches[0].clientY;
    from = nearest();
    moves = [{ y: startY, t: e.timeStamp }];
  };
  const onTouchMove = (e: TouchEvent) => {
    if (from < 0) return;
    if (e.touches.length !== 1) from = -1;
    else moves.push({ y: e.touches[0].clientY, t: e.timeStamp });
    if (moves.length > 8) moves.shift();
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (from < 0 || e.touches.length) return;
    const at = from;
    from = -1;
    const last = moves[moves.length - 1];
    const dy = startY - last.y;
    const ref = moves.find((m) => last.t - m.t <= 90) ?? moves[0];
    const v = last.t > ref.t ? (ref.y - last.y) / (last.t - ref.t) : 0;
    const decisive = Math.abs(dy) > innerHeight * 0.14 || (Math.abs(v) > 0.3 && Math.abs(dy) > 24);
    // Not decisive: back to the step it was on (the page's snapping would too).
    const to = decisive && Math.sign(v || dy) === Math.sign(dy) ? at + Math.sign(dy) : at;
    let y: number;
    if (to < 0) y = top(section!);
    else if (to >= stops.length) {
      const next = section!.nextElementSibling;
      y = next ? top(next) : top(wrap!) + wrap!.offsetHeight;
    } else y = top(stops[to]);
    scrollTo({ top: y, behavior: "smooth" });
  };

  measure();
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  addEventListener("touchstart", onTouchStart, { passive: true });
  addEventListener("touchmove", onTouchMove, { passive: true });
  addEventListener("touchend", onTouchEnd, { passive: true });
  addEventListener("touchcancel", onTouchEnd, { passive: true });
  return {
    stop() {
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
      removeEventListener("touchstart", onTouchStart);
      removeEventListener("touchmove", onTouchMove);
      removeEventListener("touchend", onTouchEnd);
      removeEventListener("touchcancel", onTouchEnd);
      cancelAnimationFrame(raf);
      html.removeAttribute("data-storysnap");
      section.removeAttribute("data-story");
      steps.forEach((s) => (s.removeAttribute("data-on"), s.removeAttribute("data-past")));
    },
  };
}
