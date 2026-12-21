/**
 * Reels: the films one per screen, down the page. The one in the middle of
 * the screen plays by itself, in full and with its sound; scrolling on
 * moves the sound to the next one. Pressing the picture pauses or plays.
 *
 * A single <video> element moves from reel to reel. Browsers only let a
 * page play sound after the visitor has touched, clicked or typed on it;
 * one element means one unlock covers every film (iPhones unlock each
 * element separately) and only the film on screen is ever downloaded.
 * Until that first touch a film plays muted, with a "tap for sound" hint.
 *
 * Plain DOM, no framework: the static preview reuses it.
 */
import { ambient, type AmbientHandle, type Rgb } from "./ambient";

export interface ReelsLabels {
  play: string;
  pause: string;
}

const KEY = "deaa-sound";

function stored(): boolean {
  try {
    return sessionStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function reels(root: HTMLElement, labels: ReelsLabels) {
  const items = [...root.querySelectorAll<HTMLElement>(".reel")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const video = document.createElement("video");
  video.className = "reel__video";
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.loop = true;
  video.preload = "auto";
  video.setAttribute("aria-hidden", "true");
  video.tabIndex = -1;

  /** The visitor wants sound (the sound button); until they touch the page, it may still be blocked. */
  let want = stored();
  let active = -1;
  let candidate = -1;
  let userPaused = false;
  let hiddenPaused = false;
  let amb: AmbientHandle | null = null;
  let token = 0;
  let raf = 0;
  let bar = 0;
  let settle = 0;

  const tintOf = (el: HTMLElement) => el.dataset.tint?.split(" ").map(Number) as Rgb | undefined;

  function sync() {
    root.dataset.sound = !want ? "off" : video.muted ? "tap" : "on";
    items.forEach((it, i) => {
      const playing = i === active && !video.paused;
      it.toggleAttribute("data-playing", playing);
      const toggle = it.querySelector<HTMLElement>(".reel__toggle");
      toggle?.setAttribute("aria-label", `${playing ? labels.pause : labels.play}: ${it.dataset.title ?? ""}`);
      it.querySelector(".reel__sound")?.setAttribute("aria-pressed", String(want));
    });
  }

  async function start() {
    const mine = ++token;
    video.muted = !want;
    try {
      await video.play();
    } catch {
      if (mine !== token) return;
      // Sound is not allowed yet: play muted until the first touch.
      if (!video.muted) {
        video.muted = true;
        try {
          await video.play();
        } catch {
          /* the poster stays */
        }
      }
    }
    if (mine === token) sync();
  }

  function progress() {
    bar = 0;
    const it = items[active];
    if (!it) return;
    const d = video.duration;
    it.style.setProperty("--t", d ? (video.currentTime / d).toFixed(4) : "0");
    if (!video.paused) bar = requestAnimationFrame(progress);
  }

  function activate(i: number) {
    if (i === active) return;
    token++;
    amb?.stop();
    amb = null;
    if (active >= 0) items[active].removeAttribute("data-active");
    active = i;
    userPaused = false;
    if (i < 0) {
      video.pause();
      sync();
      return;
    }
    const it = items[i];
    it.setAttribute("data-active", "");
    const screen = it.querySelector<HTMLElement>(".reel__screen")!;
    screen.insertBefore(video, screen.querySelector(".reel__shade"));
    const src = it.dataset.src!;
    if (video.getAttribute("src") !== src) {
      video.poster = it.dataset.poster ?? "";
      video.src = src;
    } else video.currentTime = 0;
    const glow = it.querySelector<HTMLCanvasElement>(".reel__glow");
    if (glow) amb = ambient(video, glow, tintOf(it), { light: false });
    if (reduce) sync();
    else start();
  }

  /** The reel whose picture is nearest the middle of the screen, if one is near enough. */
  function measure() {
    raf = 0;
    const vh = innerHeight;
    let best = -1;
    let dist = Infinity;
    items.forEach((it, i) => {
      const r = it.querySelector(".reel__screen")!.getBoundingClientRect();
      const off = (r.top + r.height / 2 - vh / 2) / vh;
      it.style.setProperty("--p", Math.max(-1.5, Math.min(1.5, off)).toFixed(3));
      if (Math.abs(off) < 0.3 && Math.abs(off) < dist) {
        dist = Math.abs(off);
        best = i;
      }
    });
    if (best === candidate) return;
    candidate = best;
    // Wait for the scroll to rest a moment, so flicking past a film does not start it.
    clearTimeout(settle);
    settle = window.setTimeout(() => activate(candidate), best < 0 ? 0 : 140);
  }
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(measure);
  };

  function unmute() {
    if (!want || active < 0 || !video.muted) return;
    video.muted = false;
    if (video.paused && !userPaused && !reduce) video.play().catch(() => {});
    sync();
  }

  /** The first touch, click or key anywhere gives the film its sound. */
  const onGesture = (e: Event) => {
    if ((e.target as Element | null)?.closest?.(".reel__toggle, .reel__sound")) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    unmute();
  };

  const onToggle = (e: MouseEvent) => {
    const t = e.target as Element;
    const it = t.closest<HTMLElement>(".reel");
    if (!it) return;
    const i = items.indexOf(it);
    if (t.closest(".reel__sound")) {
      want = !want;
      try {
        sessionStorage.setItem(KEY, want ? "on" : "off");
      } catch {
        /* private mode */
      }
      if (i !== active) activate(i);
      video.muted = !want;
      if (want && video.paused && !userPaused) video.play().catch(() => {});
      sync();
      return;
    }
    if (!t.closest(".reel__toggle")) return;
    clearTimeout(settle);
    if (i !== active) {
      activate(i);
      if (reduce) start();
      return;
    }
    // The first press on a muted film gives it its sound rather than pausing it.
    if (want && video.muted && !video.paused) {
      unmute();
      return;
    }
    if (video.paused) {
      userPaused = false;
      start();
    } else {
      userPaused = true;
      video.pause();
    }
    it.toggleAttribute("data-flash", false);
    void it.offsetWidth;
    it.toggleAttribute("data-flash", true);
  };

  const onPlay = () => {
    sync();
    if (!bar) bar = requestAnimationFrame(progress);
  };
  const onVisibility = () => {
    if (document.hidden) {
      hiddenPaused = !video.paused;
      video.pause();
    } else if (hiddenPaused && active >= 0) {
      hiddenPaused = false;
      video.play().catch(() => {});
    }
  };

  const gestures = ["pointerdown", "pointerup", "touchend", "keydown", "click"] as const;
  gestures.forEach((g) => document.addEventListener(g, onGesture, true));
  root.addEventListener("click", onToggle);
  video.addEventListener("play", onPlay);
  video.addEventListener("pause", sync);
  video.addEventListener("volumechange", sync);
  document.addEventListener("visibilitychange", onVisibility);
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  sync();
  measure();

  return {
    stop() {
      gestures.forEach((g) => document.removeEventListener(g, onGesture, true));
      root.removeEventListener("click", onToggle);
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(bar);
      clearTimeout(settle);
      token++;
      amb?.stop();
      video.pause();
      video.removeAttribute("src");
      video.load();
      video.remove();
    },
  };
}
