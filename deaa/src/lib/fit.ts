/**
 * Phone titles that fill the screen: on narrow screens a title marked
 * `data-fit` grows until its longest word spans the line (never past
 * FIT_MAX, never smaller than the stylesheet's size), so "Selected work"
 * stands as two big words instead of one small line. Wider screens keep
 * the stylesheet's size. Plain DOM: the static preview reuses it.
 */
const FIT_MAX = 104;
const PHONE = "(max-width: 640px)";

function fitOne(el: HTMLElement) {
  el.style.removeProperty("font-size");
  if (!matchMedia(PHONE).matches) return;
  const cs = getComputedStyle(el);
  const base = parseFloat(cs.fontSize);
  // The plain words (letter-split titles keep them for screen readers).
  const text = (el.querySelector(".sr-only")?.textContent ?? el.textContent ?? "").trim();
  if (!text) return;
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;inset-block-start:0;inset-inline-start:0";
  probe.style.font = cs.font;
  probe.style.letterSpacing = cs.letterSpacing;
  probe.style.fontFeatureSettings = cs.fontFeatureSettings;
  document.body.appendChild(probe);
  let widest = 0;
  for (const word of text.split(/\s+/)) {
    probe.textContent = word;
    widest = Math.max(widest, probe.getBoundingClientRect().width);
  }
  probe.remove();
  const room = el.clientWidth;
  if (!widest || !room) return;
  // A hair under the full width: italics and ink overhang the measured box.
  const size = Math.min(FIT_MAX, (base * room * 0.97) / widest);
  if (size > base + 1) el.style.fontSize = `${size.toFixed(1)}px`;
}

/** Fit every `[data-fit]` title now, once the fonts have loaded, and on resize. */
export function fitTitles() {
  const run = () => document.querySelectorAll<HTMLElement>("[data-fit]").forEach(fitOne);
  run();
  document.fonts?.ready.then(run);
  let t = 0;
  const onResize = () => {
    clearTimeout(t);
    t = window.setTimeout(run, 120);
  };
  addEventListener("resize", onResize);
  return {
    stop() {
      removeEventListener("resize", onResize);
      clearTimeout(t);
    },
  };
}
