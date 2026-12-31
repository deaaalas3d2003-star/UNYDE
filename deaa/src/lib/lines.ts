/**
 * The thin rules between rows (the path, Now, the facts, the disciplines,
 * the contact links) draw themselves from the start of the line to its end
 * (right to left in Arabic) as they come into view, one after another.
 * The CSS hides them only while scripting is on and motion is allowed;
 * this marks each one data-drawn when it is reached, and keeps watching
 * for new pages. Plain DOM: the static preview reuses it.
 */
export const LINES = [
  ".disciplines__list",
  ".disciplines__list li",
  ".facts",
  ".facts > div",
  ".interests__group ul",
  ".interests__group li",
  ".direct",
  ".direct a",
  ".now__list",
  ".now__item",
  ".path__item",
].join(", ");

export function lines() {
  if (!("IntersectionObserver" in window)) {
    document.documentElement.setAttribute("data-lines-off", "");
    return { stop() {} };
  }
  const seen = new WeakSet<Element>();
  let queue = 0;
  const io = new IntersectionObserver(
    (entries) => {
      const shown = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
      // Top to bottom, a beat apart.
      shown
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
        .forEach((el, i) => {
          io.unobserve(el);
          el.style.setProperty("--draw-d", `${Math.min(i, 8) * 70}ms`);
          el.setAttribute("data-drawn", "");
        });
      queue = 0;
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  const scan = () => {
    queue = 0;
    document.querySelectorAll(LINES).forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      io.observe(el);
    });
  };
  scan();
  const mo = new MutationObserver(() => {
    if (!queue) queue = requestAnimationFrame(scan);
  });
  mo.observe(document.body, { childList: true, subtree: true });
  return {
    stop() {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(queue);
    },
  };
}
