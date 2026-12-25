/**
 * Everything answers a press. Buttons and links sink a little while held
 * and spring back when let go (a Web Animation of `scale`, so it never
 * fights the transforms the elements already use); on touch screens a
 * ring of light also opens where the finger landed. Never with reduced
 * motion. Plain DOM: the static preview reuses it.
 */
const PRESS =
  ".btn, .chip, .dock__link, .dock__brand, .navlang, .mnav__link, .mnav__toggle, .mnav__brand, .reel__sound, .reel__expand, .cinema__close, .cinema__scenes button, .backlink, .nextwork__go, .direct a, .poster a, .gallery button, .scenes button, .home__links a";
const SPRING = "cubic-bezier(0.34, 1.56, 0.64, 1)";

export function press() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return { stop() {} };
  let held: { el: HTMLElement; anim: Animation; depth: number } | null = null;

  function release() {
    if (!held) return;
    const { el, depth } = held;
    held.anim.cancel();
    held = null;
    el.animate([{ scale: String(depth) }, { scale: "1" }], { duration: 520, easing: SPRING });
  }

  function ripple(x: number, y: number) {
    const dot = document.createElement("span");
    dot.className = "tap";
    dot.setAttribute("aria-hidden", "true");
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    document.body.append(dot);
    dot.addEventListener("animationend", () => dot.remove(), { once: true });
    setTimeout(() => dot.remove(), 1000);
  }

  const onDown = (e: PointerEvent) => {
    if (e.button > 0) return;
    const el = (e.target as Element | null)?.closest?.<HTMLElement>(PRESS);
    if (e.pointerType === "touch" && !document.documentElement.hasAttribute("data-lite")) ripple(e.clientX, e.clientY);
    if (!el) return;
    release();
    // Big things only lean in; small ones press properly.
    const w = el.getBoundingClientRect().width;
    const depth = w > 260 ? 0.985 : w > 120 ? 0.96 : 0.9;
    const anim = el.animate([{ scale: "1" }, { scale: String(depth) }], { duration: 120, easing: "ease-out", fill: "forwards" });
    held = { el, anim, depth };
  };

  addEventListener("pointerdown", onDown, { passive: true });
  addEventListener("pointerup", release, { passive: true });
  addEventListener("pointercancel", release, { passive: true });
  addEventListener("dragstart", release);
  return {
    stop() {
      removeEventListener("pointerdown", onDown);
      removeEventListener("pointerup", release);
      removeEventListener("pointercancel", release);
      removeEventListener("dragstart", release);
    },
  };
}
