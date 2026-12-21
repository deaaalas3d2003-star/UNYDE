/**
 * Scroll colour: as the page scrolls through the films, its light blends
 * from one film's colour to the next. Each film counts more the closer
 * its picture is to the middle of the screen, so between two films the
 * colour is a mix of both and nothing ever jumps. Away from the films the
 * light fades out. Plain DOM, no framework: the static preview reuses it.
 */
import { pageLight, type Rgb } from "./ambient";

export function scrollLight(items: { el: HTMLElement; tint: Rgb }[]) {
  let raf = 0;
  const update = () => {
    raf = 0;
    // Cinema mode has its own light, from the film itself.
    if (document.documentElement.hasAttribute("data-cinema")) return;
    const vh = innerHeight;
    let r = 0;
    let g = 0;
    let b = 0;
    let sum = 0;
    let top = 0;
    for (const { el, tint } of items) {
      const rect = el.getBoundingClientRect();
      const d = Math.abs(rect.top + rect.height / 2 - vh / 2) / (vh * 0.7);
      const k0 = Math.max(0, 1 - d);
      const k = k0 * k0 * (3 - 2 * k0);
      r += tint[0] * k;
      g += tint[1] * k;
      b += tint[2] * k;
      sum += k;
      top = Math.max(top, k);
    }
    if (sum < 0.01) pageLight(null);
    else pageLight([r / sum, g / sum, b / sum], top);
  };
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  update();
  return {
    update,
    stop() {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
      pageLight(null);
    },
  };
}
