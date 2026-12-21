/**
 * Cinema mode: a film opens out of its card into a dark theatre (a native
 * <dialog>, so focus, Escape and the inert page come for free), with a
 * burn as it opens, the film's light glowing around it, and its scenes as
 * buttons that jump to each moment. Closing shrinks it back into its card.
 * Plain DOM, no framework: the static preview reuses it.
 */
import { ambient, type AmbientHandle } from "./ambient";
import { playBurn, type Rgb } from "./film-burn";

const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = "cubic-bezier(0.2, 0.7, 0.1, 1)";

const handles = new WeakMap<HTMLDialogElement, { amb: AmbientHandle; from: HTMLElement | null; opener: Element | null }>();

function tintOf(el: HTMLElement): Rgb | undefined {
  const t = el.dataset.tint?.split(/\s+/).map(Number);
  return t && t.length === 3 ? (t as Rgb) : undefined;
}

/** The transform that makes `to` sit exactly over `from`. */
function flip(from: DOMRect, to: DOMRect) {
  const sx = from.width / to.width;
  const sy = from.height / to.height;
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  return `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
}

export function openCinema(dialog: HTMLDialogElement, from: HTMLElement | null) {
  if (dialog.open) return;
  const stage = dialog.querySelector<HTMLElement>(".cinema__stage")!;
  const video = dialog.querySelector<HTMLVideoElement>("video")!;
  const glow = dialog.querySelector<HTMLCanvasElement>(".cinema__glow")!;
  const tint = tintOf(dialog);

  const opener = document.activeElement;
  dialog.showModal();
  document.documentElement.setAttribute("data-cinema", "");
  handles.set(dialog, { amb: ambient(video, glow, tint), from, opener });

  video.muted = false;
  // The click that opened it lets the film play with sound.
  video.play().catch(() => {
    video.muted = true;
    video.play().catch(() => {});
  });

  if (reduce()) return;
  const src = from?.getBoundingClientRect();
  if (src) {
    stage.animate([{ transform: flip(src, stage.getBoundingClientRect()), borderRadius: "14px" }, { transform: "none" }], {
      duration: 760,
      easing: EASE,
    });
  }
  dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out" });
  dialog
    .querySelector(".cinema__side")
    ?.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], {
      duration: 700,
      delay: 380,
      easing: EASE,
      fill: "backwards",
    });
  playBurn({
    tint,
    host: dialog,
    origin: src ? { x: src.left + src.width / 2, y: src.top + src.height / 2 } : undefined,
  });
}

export async function closeCinema(dialog: HTMLDialogElement) {
  if (!dialog.open || dialog.dataset.closing) return;
  const stage = dialog.querySelector<HTMLElement>(".cinema__stage")!;
  const video = dialog.querySelector<HTMLVideoElement>("video")!;
  const h = handles.get(dialog);
  video.pause();

  if (!reduce()) {
    dialog.dataset.closing = "";
    playBurn({ kind: "leak", tint: tintOf(dialog), host: dialog, duration: 700 });
    const to = h?.from?.getBoundingClientRect();
    const anims = [dialog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, delay: 120, easing: "ease-in", fill: "forwards" })];
    if (to && to.width) {
      anims.push(
        stage.animate([{ transform: "none" }, { transform: flip(to, stage.getBoundingClientRect()), borderRadius: "14px" }], {
          duration: 620,
          easing: EASE,
          fill: "forwards",
        }),
      );
    }
    await Promise.all(anims.map((a) => a.finished.catch(() => {})));
    anims.forEach((a) => a.cancel());
    delete dialog.dataset.closing;
  }
  h?.amb.stop();
  handles.delete(dialog);
  document.documentElement.removeAttribute("data-cinema");
  dialog.close();
  // Back to the card that opened it.
  if (h?.opener instanceof HTMLElement && h.opener.isConnected) h.opener.focus({ preventScroll: true });
}

/** Wire one theatre: close button, backdrop click, Escape, scene buttons. */
export function wireCinema(dialog: HTMLDialogElement) {
  if (dialog.dataset.wired) return;
  dialog.dataset.wired = "";
  const video = dialog.querySelector<HTMLVideoElement>("video")!;
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeCinema(dialog);
  });
  dialog.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    if (t === dialog || t.closest("[data-cinema-close]")) closeCinema(dialog);
    const scene = t.closest<HTMLElement>("[data-at]");
    if (scene) {
      video.currentTime = Number(scene.dataset.at);
      video.play().catch(() => {});
    }
  });
  // Mark the scene that is playing.
  const scenes = [...dialog.querySelectorAll<HTMLElement>("[data-at]")];
  video.addEventListener("timeupdate", () => {
    let on = -1;
    scenes.forEach((s, i) => {
      if (video.currentTime + 0.05 >= Number(s.dataset.at)) on = i;
    });
    scenes.forEach((s, i) => s.toggleAttribute("data-on", i === on));
  });
}
