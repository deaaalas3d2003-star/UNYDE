"use client";

import { useRef, useState } from "react";
import { site } from "@/config/site";
import type { Dictionary } from "@/i18n";
import { Wordmark } from "./wordmark";

/**
 * A hotel key card, a nod to hospitality: DEAA® on the front, a magnetic
 * stripe and a thank-you on the back. It turns over when pressed and leans
 * towards the mouse. A real button, so it works with the keyboard too; the
 * faces are decoration (their contact details are listed on the page).
 */
export function KeyCard({ t, cursor }: { t: Dictionary["contact"]["card"]; cursor: string }) {
  const [flipped, setFlipped] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  function onMove(e: React.PointerEvent<HTMLButtonElement>) {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--kx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    ref.current.style.setProperty("--ky", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  }
  function onLeave() {
    ref.current?.style.setProperty("--kx", "0");
    ref.current?.style.setProperty("--ky", "0");
  }

  return (
    <button
      ref={ref}
      type="button"
      className="keycard"
      aria-pressed={flipped}
      data-cursor={cursor}
      onClick={() => setFlipped((f) => !f)}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <span className="sr-only">{t.label}</span>
      <span className="keycard__body" data-flipped={flipped} aria-hidden="true">
        <span className="keycard__face keycard__front">
          <span className="keycard__top">
            <Wordmark />
            <span className="keycard__kicker">{t.kicker}</span>
          </span>
          <span className="keycard__chip" />
          <span className="keycard__bottom">
            <span className="keycard__name latin">{site.name}</span>
            <span className="keycard__role">{t.role}</span>
          </span>
          <span className="keycard__hint">{t.hint}</span>
        </span>
        <span className="keycard__face keycard__back">
          <span className="keycard__stripe" />
          <span className="keycard__thanks">{t.thanks}</span>
          <span className="keycard__lines latin">
            <span>{site.email}</span>
            <span>{site.whatsappDisplay}</span>
          </span>
          <span className="keycard__seal latin">DEAA®</span>
        </span>
      </span>
    </button>
  );
}
