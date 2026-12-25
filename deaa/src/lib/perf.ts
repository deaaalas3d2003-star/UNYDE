/**
 * A performance budget: the page should hold 60 frames a second. On a
 * device that cannot, the heaviest effects switch themselves off
 * (html[data-lite]): the glass blur, the breathing light, the grain, the
 * film glow, the lens, the live metal logo and the liquid page change.
 * Everything else stays.
 *
 * Decided at once from what the browser says (data saver on, very little
 * memory or very few cores), or after the first seconds on the page if
 * frames keep running long. Remembered for the visit, so later pages start
 * light without a flash (the boot script reads it). Plain DOM.
 */
const KEY = "deaa-lite";
const SAMPLE_MS = 2500;
/** Median frame time above this (about 36 frames a second) means light. */
const SLOW_MS = 28;

export function goLite(why: string) {
  const root = document.documentElement;
  if (root.hasAttribute("data-lite")) return;
  root.setAttribute("data-lite", why);
  try {
    sessionStorage.setItem(KEY, why);
  } catch {
    /* private mode */
  }
  dispatchEvent(new Event("deaa:lite"));
}

export function perfBudget() {
  const root = document.documentElement;
  if (root.hasAttribute("data-lite")) return { stop() {} };
  // A visitor (or a test) can ask for the full experience whatever the device.
  try {
    if (localStorage.getItem("deaa-perf") === "full") return { stop() {} };
  } catch {
    /* private mode */
  }
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) {
    goLite("save-data");
    return { stop() {} };
  }
  if ((nav.deviceMemory ?? 8) <= 2 || (navigator.hardwareConcurrency ?? 8) <= 2) {
    goLite("device");
    return { stop() {} };
  }
  let raf = 0;
  let last = 0;
  let start = 0;
  const frames: number[] = [];
  const tick = (now: number) => {
    if (document.hidden) {
      // Hidden tabs do not draw: start again when it comes back.
      last = 0;
      raf = requestAnimationFrame(tick);
      return;
    }
    if (last) frames.push(now - last);
    else if (!start) start = now;
    last = now;
    if (now - start < SAMPLE_MS) {
      raf = requestAnimationFrame(tick);
      return;
    }
    frames.sort((a, b) => a - b);
    const median = frames[Math.floor(frames.length / 2)] ?? 0;
    root.dataset.fps = String(Math.round(1000 / Math.max(1, median)));
    if (median > SLOW_MS) goLite("slow");
  };
  // Measure once the page has settled (after the intro and the first paint).
  const t = setTimeout(() => (raf = requestAnimationFrame(tick)), 1800);
  return {
    stop() {
      clearTimeout(t);
      cancelAnimationFrame(raf);
    },
  };
}
