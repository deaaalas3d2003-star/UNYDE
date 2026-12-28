/**
 * A row that scrolls sideways while the page scrolls down: the section
 * holds still on screen (CSS sticky) and the page's own scroll slides the
 * row across, like walking past prints on a wall. Each print turns a
 * little towards the middle (--hx, -1 to 1).
 *
 * Off with reduced motion, or when the row already fits: the plain grid
 * stays. Plain DOM, no framework: the static preview reuses it.
 */
export function hscroll(root: HTMLElement, onMove?: () => void) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const pin = root.querySelector<HTMLElement>(".hscroll__pin")!;
  const track = root.querySelector<HTMLElement>(".hscroll__track")!;
  const cards = [...track.children] as HTMLElement[];
  const rtl = getComputedStyle(root).direction === "rtl";
  let dist = 0;
  let raf = 0;

  function layout() {
    root.setAttribute("data-h", "");
    root.style.removeProperty("block-size");
    // Room after the last print, so the row ends with it in the middle of the
    // screen, upright, rather than leaning off the edge.
    const last = cards[cards.length - 1];
    track.style.paddingInlineEnd = last ? `${Math.max(0, (pin.clientWidth - last.offsetWidth) / 2)}px` : "";
    dist = Math.max(0, track.scrollWidth - pin.clientWidth);
    if (dist < 8) {
      root.removeAttribute("data-h");
      root.style.removeProperty("margin-block-end");
      track.style.removeProperty("transform");
      track.style.removeProperty("padding-inline-end");
      return;
    }
    root.style.blockSize = `${pin.offsetHeight + dist}px`;
    // The prints stand in the middle of a screen-tall pin: what follows the
    // row comes up into the empty part under them as the row ends, instead
    // of after half a screen of nothing.
    const end = track.offsetTop + track.offsetHeight - parseFloat(getComputedStyle(track).paddingBlockEnd);
    root.style.marginBlockEnd = `${-Math.max(0, pin.clientHeight - end - 40)}px`;
    move();
  }

  function move() {
    raf = 0;
    if (!root.hasAttribute("data-h")) return;
    const top = root.getBoundingClientRect().top;
    const p = Math.max(0, Math.min(1, -top / dist));
    track.style.transform = `translate3d(${(rtl ? 1 : -1) * p * dist}px, 0, 0)`;
    const mid = innerWidth / 2;
    for (const c of cards) {
      const r = c.getBoundingClientRect();
      const hx = Math.max(-1, Math.min(1, (r.left + r.width / 2 - mid) / mid));
      c.style.setProperty("--hx", hx.toFixed(3));
    }
    onMove?.();
  }

  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(move);
  };

  /** A print reached with the keyboard is brought to the middle (by scrolling the page). */
  const onFocus = (e: FocusEvent) => {
    if (!root.hasAttribute("data-h")) return;
    const card = cards.find((c) => c.contains(e.target as Node));
    if (!card) return;
    cancelAnimationFrame(raf);
    move();
    const top = root.getBoundingClientRect().top;
    const p = Math.max(0, Math.min(1, -top / dist));
    const r = card.getBoundingClientRect();
    const delta = ((r.left + r.width / 2 - innerWidth / 2) * (rtl ? -1 : 1)) / dist;
    const next = Math.max(0, Math.min(1, p + delta));
    scrollTo({ top: scrollY + top + next * dist, behavior: "instant" });
  };
  // The screen, and the row itself: each print takes its own width once it
  // has loaded, so the distance to slide is measured again then.
  const ro = new ResizeObserver(layout);
  ro.observe(pin);
  ro.observe(track);
  addEventListener("scroll", onScroll, { passive: true });
  root.addEventListener("focusin", onFocus);
  layout();
  return {
    stop() {
      ro.disconnect();
      removeEventListener("scroll", onScroll);
      root.removeEventListener("focusin", onFocus);
      cancelAnimationFrame(raf);
      root.removeAttribute("data-h");
      root.style.removeProperty("block-size");
      root.style.removeProperty("margin-block-end");
      track.style.removeProperty("transform");
      track.style.removeProperty("padding-inline-end");
    },
  };
}
