/**
 * Reels: the films one per screen, down the page, as in a reels app. One
 * swipe (or one turn of the wheel, or one key) moves exactly one film; the
 * film in the middle plays by itself, in full and with its sound, and the
 * one before stops. Pressing the picture pauses or plays.
 *
 * Every reel has its own <video>, and the films next to the one on screen
 * are already loading, so the next one starts at once, without a black
 * frame. Browsers only let a page play sound after the visitor has touched,
 * clicked or typed on it (and iPhones count that per video): the first
 * touch unlocks every film at once, silently, so from then on each one
 * plays with its sound. Until then a film plays muted, with "Tap for sound".
 *
 * The one-film-per-swipe snapping is CSS on touch screens (globals.css)
 * and smooth-scroll.ts with a mouse. Plain DOM: the static preview reuses it.
 */
import { ambient, type AmbientHandle, type Rgb } from "./ambient";
import { refreshLight } from "./scroll-light";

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
  const videos = items.map((it) => it.querySelector<HTMLVideoElement>("video.reel__video")!);
  const screens = items.map((it) => it.querySelector<HTMLElement>(".reel__screen")!);
  const bars = items.map((it) => it.querySelector<HTMLElement>(".reel__bar span"));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** The visitor wants sound (the sound button); until they touch the page, it may still be blocked. */
  let want = stored();
  let active = -1;
  let userPaused = false;
  let hiddenPaused = false;
  let unlocked = false;
  let primed = false;
  let zoned = false;
  /* A flick from above (or below) that carries the page into the
     films/steps stops on the first (or last): the page's snapping only
     starts there, so without this a hard flick could sail past it. */
  let lastY = scrollY;
  // While a swipe into the films/steps lands (see entry), the page's own
  // snapping waits: it would take the flick's speed and go one past.
  // A touch screen (phone, tablet): the page is never steered among the films.
  const touch = matchMedia("(pointer: coarse)").matches;
  document.documentElement.toggleAttribute("data-touch", touch);
  let holdUntil = 0;
  let landTimer = 0;
  let fingers = 0;
  let lifted = -Infinity;
  const countDown = (e: TouchEvent) => {
    fingers = e.touches.length;
    if (!fingers) lifted = performance.now();
  };
  function catchAt(a: number, b: number) {
    if (touch) return;
    const y = scrollY;
    // (Not while it is already landing somewhere.)
    // (Nor while a link of the bar glides the page past the films to another section.)
    const fling =
      !fingers &&
      performance.now() - lifted < 5000 &&
      performance.now() > holdUntil &&
      !document.documentElement.hasAttribute("data-navglide");
    if (fling && lastY < a - 3 && y > a + 3) land(0, 4);
    else if (fling && lastY > b + 3 && y < b - 3) land(items.length - 1, 4);
    lastY = scrollY;
  }
  let amb: AmbientHandle | null = null;
  let token = 0;
  let raf = 0;
  let bar = 0;

  const tintOf = (el: HTMLElement) => el.dataset.tint?.split(" ").map(Number) as Rgb | undefined;
  const current = () => (active >= 0 ? videos[active] : null);

  function sync() {
    const v = current();
    root.dataset.sound = !want ? "off" : !v || v.muted ? (unlocked && v ? "on" : "tap") : "on";
    items.forEach((it, i) => {
      const playing = i === active && !videos[i].paused;
      it.toggleAttribute("data-playing", playing);
      it.querySelector(".reel__toggle")?.setAttribute("aria-label", `${playing ? labels.pause : labels.play}: ${it.dataset.title ?? ""}`);
      it.querySelector(".reel__sound")?.setAttribute("aria-pressed", String(want));
    });
  }

  /** Load the film on screen and its neighbours; leave the others alone. */
  function prime(i: number, reach = 1) {
    videos.forEach((v, j) => {
      const near = Math.abs(j - i) <= reach;
      if (near && v.preload !== "auto") {
        v.preload = "auto";
        if (v.readyState === 0) v.load();
      }
    });
  }

  async function start(v: HTMLVideoElement) {
    const mine = ++token;
    v.muted = !want;
    try {
      await v.play();
    } catch {
      if (mine !== token) return;
      // Sound is not allowed yet: play muted until the first touch.
      if (!v.muted) {
        v.muted = true;
        try {
          await v.play();
        } catch {
          /* the first frame stays */
        }
      }
    }
    if (mine === token) sync();
  }

  function progress() {
    bar = 0;
    const v = current();
    if (!v) return;
    // On the bar itself: a change on the reel would repaint the whole film's glow every frame.
    bars[active]?.style.setProperty("--t", v.duration ? (v.currentTime / v.duration).toFixed(4) : "0");
    if (!v.paused) bar = requestAnimationFrame(progress);
  }

  function activate(i: number) {
    if (i === active) return;
    token++;
    amb?.stop();
    amb = null;
    const old = current();
    if (old) {
      old.pause();
      items[active].removeAttribute("data-active");
      // Coming back to a film carries on where it was left: starting again
      // from the top looked like loading again (the Supra opens in the dark).
    }
    active = i;
    userPaused = false;
    if (i < 0) return sync();
    items[i].setAttribute("data-active", "");
    // UI sounds (sound.ts) answer with a soft tick when a film changes.
    if (old) dispatchEvent(new CustomEvent("deaa:reel"));
    prime(i);
    const v = videos[i];
    const glow = items[i].querySelector<HTMLCanvasElement>(".reel__glow");
    // The page's light follows the colours of the frame playing (scroll-light.ts reads data-live).
    const it = items[i];
    if (glow)
      amb = ambient(v, glow, tintOf(it), {
        light: false,
        onColour: (c) => {
          it.dataset.live = c.map((n) => Math.round(n)).join(" ");
          refreshLight();
        },
      });
    if (reduce) sync();
    else start(v);
  }

  const centreOf = (i: number) => {
    const r = items[i].getBoundingClientRect();
    return scrollY + r.top + r.height / 2 - innerHeight / 2;
  };

  /** The reel nearest the middle of the screen, as soon as it is the nearer of two (mid-swipe). */
  function measure() {
    raf = 0;
    // Full screen (cinema.ts): the film on screen stays the one playing.
    if (document.documentElement.hasAttribute("data-cinema")) return;
    const vh = innerHeight;
    let best = -1;
    let dist = Infinity;
    screens.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const off = (r.top + r.height / 2 - vh / 2) / vh;
      items[i].style.setProperty("--p", Math.max(-1.5, Math.min(1.5, off)).toFixed(3));
      if (Math.abs(off) < 0.42 && Math.abs(off) < dist) {
        dist = Math.abs(off);
        best = i;
      }
    });
    const list = root.firstElementChild!.getBoundingClientRect();
    // Nothing loads until the films come near: then the first one, so it starts at once.
    if (active < 0 && !primed && list.top < vh * 1.5 && list.bottom > -vh * 0.5) {
      primed = true;
      prime(best >= 0 ? best : 0, 0);
    }
    // Snap one film per swipe only while the middle of the screen is on the films.
    document.documentElement.toggleAttribute("data-reelsnap", list.top < vh / 2 && list.bottom > vh / 2);
    // The page's own snapping (touch) only between the first film and the
    // last: above or below them it lets go, so scrolling back up to the
    // heading is never pulled back to the first film.
    // (Either centre counts: the film's own, or its card's, caption and all.)
    const mid = (el: Element) => {
      const r = el.getBoundingClientRect();
      return scrollY + r.top + r.height / 2 - vh / 2;
    };
    const n = items.length - 1;
    catchAt(centreOf(0), centreOf(n));
    zoned =
      !touch &&
      scrollY > Math.min(centreOf(0), mid(screens[0])) - 3 &&
      scrollY < Math.max(centreOf(n), mid(screens[n])) + 3 &&
      !(entry && fingers) &&
      performance.now() > holdUntil;
    document.documentElement.toggleAttribute("data-reelzone", zoned);
    if (heading >= 0) {
      // On the way to the film a swipe chose: it is already playing.
      if (best !== heading && performance.now() < headingUntil) return;
      heading = -1;
    }
    activate(best);
  }
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(measure);
  };

  /**
   * Inside a touch, click or key press: let every film play with sound from
   * now on. Each is started and stopped at once (no sound comes out), which
   * is what an iPhone needs to allow it later; the one on screen just gets
   * its sound.
   */
  function unlock(withActive: boolean) {
    if (!unlocked) {
      unlocked = true;
      videos.forEach((v, j) => {
        if (j === active) return;
        const was = v.muted;
        v.muted = false;
        v.play().catch(() => {});
        v.pause();
        v.muted = was;
      });
    }
    const v = current();
    if (withActive && want && v?.muted) {
      v.muted = false;
      if (v.paused && !userPaused && !reduce) v.play().catch(() => {});
    }
    sync();
  }

  const onGesture = (e: Event) => {
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    // The picture and the sound button decide for themselves what a press does to the film on screen.
    unlock(!(e.target as Element | null)?.closest?.(".reel__toggle, .reel__sound"));
  };

  const onClick = (e: MouseEvent) => {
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
      const v = current()!;
      v.muted = !want;
      if (want && v.paused && !userPaused) v.play().catch(() => {});
      return sync();
    }
    if (!t.closest(".reel__toggle")) return;
    if (i !== active) {
      activate(i);
      if (reduce) start(videos[i]);
      return;
    }
    const v = videos[i];
    // The first press on a muted film gives it its sound rather than pausing it.
    if (want && v.muted && !v.paused) {
      v.muted = false;
      return sync();
    }
    if (v.paused) {
      userPaused = false;
      start(v);
    } else {
      userPaused = true;
      v.pause();
    }
    it.toggleAttribute("data-flash", false);
    void it.offsetWidth;
    it.toggleAttribute("data-flash", true);
  };

  /*
   * A swipe: as in a reels app, a short quick flick or a drag past a
   * fraction of the screen goes on to the next film (or back), whatever the
   * browser's own snapping would make of it; a slow, short drag goes back.
   */
  let heading = -1;
  let headingUntil = 0;
  let touchY = 0;
  let touchAt = -1;
  let entry = 0; // 1: just above the first film, -1: just below the last
  let moves: { y: number; t: number }[] = [];
  const onTouchStart = (e: TouchEvent) => {
    const html = document.documentElement;
    entry = 0;
    // A new touch ends any landing in progress (the finger has stopped the page).
    clearTimeout(landTimer);
    if (holdUntil && items.length) {
      holdUntil = 0;
      zoned = scrollY > centreOf(0) - 3 && scrollY < centreOf(items.length - 1) + 3;
      html.toggleAttribute("data-reelzone", zoned);
    }
    if (e.touches.length === 1 && !zoned && items.length) {
      // Within a screen of the films: a swipe towards them lands on the
      // first (or last) film, never one past it.
      const a = centreOf(0), b = centreOf(items.length - 1);
      if (scrollY < a && scrollY > a - innerHeight) entry = 1;
      else if (scrollY > b && scrollY < b + innerHeight) entry = -1;
    }
    if (e.touches.length !== 1 || (!zoned && !entry) || html.hasAttribute("data-cinema")) {
      touchAt = -1;
      return;
    }
    touchY = e.touches[0].clientY;
    touchAt = entry ? 0 : active;
    moves = [{ y: touchY, t: e.timeStamp }];
  };
  const onTouchMove = (e: TouchEvent) => {
    if (touchAt < 0) return;
    if (e.touches.length !== 1) touchAt = -1;
    else moves.push({ y: e.touches[0].clientY, t: e.timeStamp });
    if (moves.length > 8) moves.shift();
  };
  /** Bring the page to rest on a film (the flick's own momentum can drift on after). */
  function land(i: number, tries: number) {
    holdUntil = performance.now() + 700;
    // Stop the flick's own momentum first (a moment of no scrolling ends it),
    // so the page does not drift on once it has landed.
    const root = document.documentElement;
    if (tries === 4) {
      root.style.overflow = "hidden";
      void root.offsetHeight;
      root.style.overflow = "";
    }
    scrollTo({ top: centreOf(i), behavior: reduce ? "instant" : "smooth" });
    heading = i;
    headingUntil = performance.now() + 900;
    activate(i);
    clearTimeout(landTimer);
    landTimer = window.setTimeout(() => {
      // A long flick's own momentum can carry on after: land again until the page rests.
      if (tries > 1 && Math.abs(centreOf(i) - scrollY) > 2) land(i, tries - 1);
      else {
        if (Math.abs(centreOf(i) - scrollY) > 2) scrollTo({ top: centreOf(i), behavior: "instant" });
        holdUntil = 0;
        onScroll();
      }
    }, 720);
  }
  const onTouchEnd = (e: TouchEvent) => {
    if (touchAt < 0 || e.touches.length) return;
    const from = touchAt;
    touchAt = -1;
    const last = moves[moves.length - 1];
    const dy = touchY - last.y;
    const ref = moves.find((m) => last.t - m.t <= 90) ?? moves[0];
    const v = last.t > ref.t ? (ref.y - last.y) / (last.t - ref.t) : 0;
    const decisive = Math.abs(dy) > innerHeight * 0.14 || (Math.abs(v) > 0.3 && Math.abs(dy) > 24);
    const entry0 = entry;
    if (entry) {
      entry = 0;
      if (decisive && Math.sign(dy) === entry0 && Math.sign(v || dy) === entry0) {
        const to = entry0 > 0 ? 0 : items.length - 1;
        if (!touch) land(to, 4);
        else {
          // One smooth move, never repeated: repeating it fought the
          // swipe's own momentum on an iPhone (stuck for up to 3 s).
          scrollTo({ top: centreOf(to), behavior: reduce ? "instant" : "smooth" });
          heading = to;
          headingUntil = performance.now() + 900;
          activate(to);
        }
      }
      return;
    }
    if (!decisive || Math.sign(v || dy) !== Math.sign(dy)) {
      // A short drag: back to the film it was on (the drag may have let go of the snapping).
      if (from >= 0 && dy) scrollTo({ top: centreOf(from), behavior: reduce ? "instant" : "smooth" });
      return;
    }
    const to = from + Math.sign(dy);
    if (to < 0 || to >= items.length) {
      // Out of the films: let go now, and stay let go while the page moves
      // away (its first frame is still within a hair of the film).
      holdUntil = performance.now() + 900;
      setTimeout(onScroll, 920);
      zoned = false;
      document.documentElement.removeAttribute("data-reelzone");
      // Out of the films: on to the section below, or back to the heading above
      // (where the page's own snapping would go after a long fling).
      const block = root.closest(".block");
      const edge = to < 0 ? block?.querySelector(".block__head") : block?.nextElementSibling;
      if (edge) scrollTo({ top: edge.getBoundingClientRect().top + scrollY, behavior: reduce ? "instant" : "smooth" });
      return;
    }
    scrollTo({ top: centreOf(to), behavior: reduce ? "instant" : "smooth" });
    // Start it now, while the page is still moving, as a reels app does.
    heading = to;
    headingUntil = performance.now() + 900;
    activate(to);
  };

  const onPlay = (e: Event) => {
    if (e.target !== current()) return;
    sync();
    if (!bar) bar = requestAnimationFrame(progress);
  };
  const onVisibility = () => {
    const v = current();
    if (document.hidden) {
      hiddenPaused = !!v && !v.paused;
      v?.pause();
    } else if (hiddenPaused && v) {
      hiddenPaused = false;
      v.play().catch(() => {});
    }
  };

  const gestures = ["pointerdown", "pointerup", "touchend", "keydown", "click"] as const;
  gestures.forEach((g) => document.addEventListener(g, onGesture, true));
  root.addEventListener("click", onClick);
  videos.forEach((v) => {
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", sync);
    v.addEventListener("volumechange", sync);
  });
  document.addEventListener("visibilitychange", onVisibility);
  // A touch screen: the page scrolls freely among the films, as everywhere
  // else (the film in the middle of the screen plays). Every way of steering
  // a swipe to a film fought the iPhone's own scrolling: it stuck between
  // films, and pulled the page back to a film from the designs below them
  // or from the heading above them.
  if (!touch) addEventListener("touchstart", onTouchStart, { passive: true });
  addEventListener("touchstart", countDown, { passive: true });
  addEventListener("touchend", countDown, { passive: true });
  addEventListener("touchcancel", countDown, { passive: true });
  addEventListener("touchmove", onTouchMove, { passive: true });
  addEventListener("touchend", onTouchEnd, { passive: true });
  addEventListener("touchcancel", onTouchEnd, { passive: true });
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  sync();
  measure();

  return {
    stop() {
      gestures.forEach((g) => document.removeEventListener(g, onGesture, true));
      root.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      removeEventListener("touchstart", onTouchStart);
      removeEventListener("touchstart", countDown);
      removeEventListener("touchend", countDown);
      removeEventListener("touchcancel", countDown);
      removeEventListener("touchmove", onTouchMove);
      removeEventListener("touchend", onTouchEnd);
      removeEventListener("touchcancel", onTouchEnd);
      cancelAnimationFrame(raf);
      clearTimeout(landTimer);
      cancelAnimationFrame(bar);
      document.documentElement.removeAttribute("data-reelsnap");
      document.documentElement.removeAttribute("data-reelzone");
      token++;
      amb?.stop();
      videos.forEach((v) => {
        v.pause();
        v.removeEventListener("play", onPlay);
        v.removeEventListener("pause", sync);
        v.removeEventListener("volumechange", sync);
      });
    },
  };
}
