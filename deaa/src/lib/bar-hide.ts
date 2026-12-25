/**
 * The bar steps aside while you read: scrolling down slides it off the
 * bottom of the screen, scrolling up (even a little) brings it back, and it
 * is always there at the top and the very end of a page, while its menu is
 * open, while a key has put the focus in it, and always on the home page. With reduced motion it
 * stays put. Plain DOM: the static preview reuses it.
 */
export function barHide() {
  const html = document.documentElement;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return { stop() {} };
  let last = scrollY;
  let run = 0; // distance scrolled in the current direction
  let raf = 0;

  const show = () => html.removeAttribute("data-barhide");
  function check() {
    raf = 0;
    const y = scrollY;
    const d = y - last;
    last = y;
    const nav = document.querySelector(".sitenav");
    const atEnd = y + innerHeight >= document.documentElement.scrollHeight - 48;
    // On the home page the bar (with the deaa name) stays where it is.
    if (y < 80 || atEnd || document.querySelector(".shell--home") || document.querySelector(".mnav__panel") || nav?.contains(document.activeElement)) {
      run = 0;
      show();
      return;
    }
    run = Math.sign(d) === Math.sign(run) ? run + d : d;
    if (run > 28) html.setAttribute("data-barhide", "");
    else if (run < -10) show();
  }
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(check);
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
      show();
    },
  };
}
