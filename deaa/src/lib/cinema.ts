/**
 * Cinema: a reel's film opens to the whole screen. The page darkens and
 * the picture grows out of its place in one movement (the same <video>,
 * still playing, with its sound); under it, a bar to move through the film
 * and its scenes. Escape, the close button or a swipe down sends it back
 * to its place. A native <dialog>: focus stays inside while it is open.
 * Plain DOM: the static preview reuses it.
 */

function clock(t: number) {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function cinema(root: HTMLElement) {
  const dialog = root.querySelector<HTMLDialogElement>("dialog.cinema");
  if (!dialog) return { stop() {} };
  const stage = dialog.querySelector<HTMLElement>(".cinema__stage")!;
  const seek = dialog.querySelector<HTMLInputElement>(".cinema__seek")!;
  const time = dialog.querySelector<HTMLElement>(".cinema__time")!;
  const title = dialog.querySelector<HTMLElement>(".cinema__title")!;
  const items = [...root.querySelectorAll<HTMLElement>(".reel")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "cubic-bezier(0.16, 1, 0.3, 1)"; // --ease in globals.css

  let open = -1;
  let video: HTMLVideoElement | null = null;
  let raf = 0;
  let busy = false;
  let startY = -1;

  const screenOf = (i: number) => items[i].querySelector<HTMLElement>(".reel__screen")!;

  /** Move the picture from one box to where it is now, as one animation. */
  function fly(from: DOMRect, ms: number, back = false) {
    const to = stage.getBoundingClientRect();
    const sx = from.width / to.width;
    const sy = from.height / to.height;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const there = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
    const frames = back ? [{ transform: "none" }, { transform: there }] : [{ transform: there }, { transform: "none" }];
    return stage.animate(frames, { duration: reduce ? 0 : ms, easing: EASE, fill: "forwards" }).finished;
  }

  function tick() {
    raf = 0;
    if (!video || open < 0) return;
    if (video.duration) {
      seek.max = String(video.duration);
      if (document.activeElement !== seek || !seek.matches(":active")) seek.value = String(video.currentTime);
      seek.style.setProperty("--t", (video.currentTime / video.duration).toFixed(4));
      time.textContent = `${clock(video.currentTime)} / ${clock(video.duration)}`;
    }
    dialog!.querySelectorAll<HTMLElement>(".cinema__scenes:not([hidden]) [data-at]").forEach((b, k, all) => {
      const at = Number(b.dataset.at);
      const next = Number(all[k + 1]?.dataset.at ?? Infinity);
      b.toggleAttribute("data-on", !!video && video.currentTime + 0.05 >= at && video.currentTime < next);
    });
    dialog!.toggleAttribute("data-playing", !!video && !video.paused);
    raf = requestAnimationFrame(tick);
  }

  async function show(i: number) {
    if (busy || open >= 0) return;
    busy = true;
    open = i;
    const screen = screenOf(i);
    video = screen.querySelector("video");
    const from = screen.getBoundingClientRect();
    title.textContent = items[i].dataset.title ?? "";
    dialog!.querySelectorAll<HTMLElement>(".cinema__scenes").forEach((s) => (s.hidden = s.dataset.for !== String(i)));
    dialog!.style.setProperty("--tint", items[i].dataset.tint ?? "255 255 255");
    document.documentElement.setAttribute("data-cinema", "");
    dialog!.showModal();
    if (video) {
      const playing = !video.paused;
      stage.prepend(video);
      if (playing && video.paused) video.play().catch(() => {});
    }
    dialog!.setAttribute("data-open", "");
    if (!raf) raf = requestAnimationFrame(tick);
    await fly(from, 650);
    busy = false;
  }

  async function hide() {
    if (busy || open < 0) return;
    busy = true;
    const i = open;
    const screen = screenOf(i);
    dialog!.removeAttribute("data-open");
    await fly(screen.getBoundingClientRect(), 520, true);
    if (video) {
      const playing = !video.paused;
      screen.insertBefore(video, screen.querySelector(".reel__shade"));
      if (playing && video.paused) video.play().catch(() => {});
    }
    stage.getAnimations().forEach((a) => a.cancel());
    dialog!.close();
    document.documentElement.removeAttribute("data-cinema");
    cancelAnimationFrame(raf);
    raf = 0;
    open = -1;
    video = null;
    busy = false;
    items[i].querySelector<HTMLElement>(".reel__expand")?.focus({ preventScroll: true });
  }

  const onRootClick = (e: MouseEvent) => {
    const b = (e.target as Element).closest<HTMLElement>(".reel__expand");
    if (!b) return;
    const it = b.closest<HTMLElement>(".reel");
    if (it) show(items.indexOf(it));
  };

  const onDialogClick = (e: MouseEvent) => {
    const t = e.target as Element;
    if (t.closest(".cinema__close") || t === dialog) return void hide();
    const at = t.closest<HTMLElement>("[data-at]");
    if (at && video) {
      video.currentTime = Number(at.dataset.at);
      video.play().catch(() => {});
      return;
    }
    if (t.closest(".cinema__stage") && video) {
      if (video.paused) video.play().catch(() => {});
      else video.pause();
    }
  };

  const onSeek = () => {
    if (video) video.currentTime = Number(seek.value);
  };
  const onCancel = (e: Event) => {
    e.preventDefault();
    hide();
  };
  const onTouchStart = (e: TouchEvent) => {
    startY = e.touches.length === 1 && !(e.target as Element).closest(".cinema__bar") ? e.touches[0].clientY : -1;
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (startY < 0) return;
    const dy = e.changedTouches[0].clientY - startY;
    startY = -1;
    if (dy > 90) hide();
  };

  root.addEventListener("click", onRootClick);
  dialog.addEventListener("click", onDialogClick);
  dialog.addEventListener("cancel", onCancel);
  dialog.addEventListener("touchstart", onTouchStart, { passive: true });
  dialog.addEventListener("touchend", onTouchEnd, { passive: true });
  seek.addEventListener("input", onSeek);

  return {
    stop() {
      root.removeEventListener("click", onRootClick);
      dialog.removeEventListener("click", onDialogClick);
      dialog.removeEventListener("cancel", onCancel);
      dialog.removeEventListener("touchstart", onTouchStart);
      dialog.removeEventListener("touchend", onTouchEnd);
      seek.removeEventListener("input", onSeek);
      cancelAnimationFrame(raf);
      if (dialog.open) dialog.close();
      document.documentElement.removeAttribute("data-cinema");
    },
  };
}
