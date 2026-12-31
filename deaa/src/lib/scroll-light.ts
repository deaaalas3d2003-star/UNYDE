/**
 * Scroll colour: as the page scrolls through the work, its light blends
 * from one piece's colour to the next. Each piece counts more the closer
 * it is to the middle of the screen, so between two the colour is a mix
 * of both and nothing ever jumps. Away from the work the light fades out.
 *
 * Several groups can be lit at once (the films, then the posters, which
 * slide sideways): one light is worked out from all of them. Plain DOM,
 * no framework: the static preview reuses it.
 */
import { pageLight, type Rgb } from "./ambient";

interface Item {
  el: HTMLElement;
  /** The piece's set colour, used until (or unless) `live` gives one. */
  tint: Rgb;
  /** The colour of what it shows right now: the playing frame, the picture. */
  live?: () => Rgb | null;
}
interface Group {
  items: Item[];
  reach: number;
  /** Also weigh how near the middle each piece is across the screen (a sideways row). */
  across: boolean;
}

const groups = new Set<Group>();
let raf = 0;

const near = (d: number) => {
  const k = Math.max(0, 1 - d);
  return k * k * (3 - 2 * k);
};

function update() {
  raf = 0;
  const vw = innerWidth;
  const vh = innerHeight;
  let r = 0;
  let g = 0;
  let b = 0;
  let sum = 0;
  let top = 0;
  for (const { items, reach, across } of groups) {
    for (const { el, tint: set, live } of items) {
      const tint = live?.() ?? set;
      const rect = el.getBoundingClientRect();
      let k = near(Math.abs(rect.top + rect.height / 2 - vh / 2) / (vh * reach));
      if (across) k *= near(Math.abs(rect.left + rect.width / 2 - vw / 2) / (vw * 0.6));
      r += tint[0] * k;
      g += tint[1] * k;
      b += tint[2] * k;
      sum += k;
      top = Math.max(top, k);
    }
  }
  if (sum < 0.01) pageLight(null);
  else pageLight([r / sum, g / sum, b / sum], top);
}

const onScroll = () => {
  if (!raf) raf = requestAnimationFrame(update);
};

/** Work the light out again now (a piece's colour changed while still). */
export function refreshLight() {
  onScroll();
}

/** Reads the colour a piece keeps in data-live ("r g b"), set as it plays or loads. */
export function liveOf(el: HTMLElement) {
  return () => {
    const v = el.dataset.live?.split(" ").map(Number);
    return v && v.length === 3 ? (v as Rgb) : null;
  };
}

export function scrollLight(items: Item[], { reach = 0.7, across = false } = {}) {
  const group: Group = { items, reach, across };
  if (!groups.size) {
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
  }
  groups.add(group);
  update();
  return {
    update,
    stop() {
      groups.delete(group);
      if (groups.size) return update();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
      raf = 0;
      pageLight(null);
    },
  };
}
