/**
 * The business card turns over: a press (mouse, touch, Enter or Space)
 * spins it half a turn with a small lift. It can also be turned by hand:
 * drag it (a finger sideways, or the mouse any way) and it follows in 3D,
 * then lands on whichever face is nearer, carried on by the speed of the
 * throw. It leans towards the mouse while hovered.
 * Sets --turn, --rx and --ry on .bcard__spin, data-lift on .bcard__lift and
 * aria-pressed (the back is showing) on the card. Plain DOM: the static
 * preview reuses it.
 */
export function cardTurn(card: HTMLElement) {
  const spin = card.querySelector<HTMLElement>(".bcard__spin")!;
  const lift = card.querySelector<HTMLElement>(".bcard__lift")!;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const dir = () => (getComputedStyle(card).direction === "rtl" ? -1 : 1);
  let turns = 0;
  let dragged = false;
  let drag: { id: number; x: number; y: number; from: number; ry: number; rx: number; moved: boolean; v: number; t: number } | null = null;

  function show(n: number) {
    turns = n;
    spin.style.setProperty("--turn", String(n));
    lift.setAttribute("data-lift", n === 0 ? "none" : String(Math.abs(n) % 2));
    card.setAttribute("aria-pressed", String(Math.abs(n) % 2 === 1));
  }

  function onClick() {
    // A drag already turned it: the click that ends it does nothing more.
    if (dragged) {
      dragged = false;
      return;
    }
    spin.style.removeProperty("--ry");
    show(turns + 1);
  }

  function onDown(e: PointerEvent) {
    if (e.button !== 0 || reduce.matches) return;
    const a = turns * 180 * dir();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: a, ry: a, rx: 0, moved: false, v: 0, t: e.timeStamp };
  }

  function onMove(e: PointerEvent) {
    if (drag && drag.id === e.pointerId) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        spin.setAttribute("data-drag", "");
        card.setPointerCapture?.(e.pointerId);
      }
      const ry = drag.from + dx * 0.5;
      // Speed of the throw, in degrees per millisecond, smoothed.
      if (e.timeStamp > drag.t) drag.v = drag.v * 0.6 + ((ry - drag.ry) / (e.timeStamp - drag.t)) * 0.4;
      drag.t = e.timeStamp;
      drag.ry = ry;
      drag.rx = Math.max(-60, Math.min(60, -dy * 0.4));
      spin.style.setProperty("--ry", `${ry}deg`);
      spin.style.setProperty("--rx", `${drag.rx}deg`);
      return;
    }
    if (e.pointerType !== "mouse") return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--kx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    card.style.setProperty("--ky", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  }

  function onUp(e: PointerEvent) {
    const d = drag;
    if (!d || d.id !== e.pointerId) return;
    drag = null;
    if (!d.moved) return;
    // The click that may follow this pointerup comes before any timer: swallow only that one.
    dragged = e.type === "pointerup";
    setTimeout(() => (dragged = false), 0);
    // Carry on with the throw for a moment, then land on the nearer face.
    const n = Math.round((d.ry + d.v * 220) / 180);
    spin.removeAttribute("data-drag");
    spin.style.removeProperty("--rx");
    spin.style.setProperty("--ry", `${n * 180}deg`);
    show(n * dir());
  }

  function onLeave() {
    card.style.setProperty("--kx", "0");
    card.style.setProperty("--ky", "0");
  }

  card.addEventListener("click", onClick);
  card.addEventListener("pointerdown", onDown);
  card.addEventListener("pointermove", onMove);
  card.addEventListener("pointerup", onUp);
  card.addEventListener("pointercancel", onUp);
  card.addEventListener("pointerleave", onLeave);
  return {
    stop() {
      card.removeEventListener("click", onClick);
      card.removeEventListener("pointerdown", onDown);
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerup", onUp);
      card.removeEventListener("pointercancel", onUp);
      card.removeEventListener("pointerleave", onLeave);
    },
  };
}
