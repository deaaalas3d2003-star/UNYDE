"use client";

import { useRef, useState } from "react";
import { site } from "@/config/site";
import type { Dictionary } from "@/i18n";
import type { QrMatrix } from "@/lib/qr";

function Qr({ qr }: { qr: QrMatrix }) {
  return (
    <svg
      className="bcard__qr"
      viewBox={`-2 -2 ${qr.size + 4} ${qr.size + 4}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      data-real={qr.real}
    >
      <path d={qr.path} fill="currentColor" />
    </svg>
  );
}

/**
 * The "deaa" logo: round lowercase letters in one weight that run into
 * each other; each is laid over the one before with a thin cut of the
 * board's black, so the overlaps read like folded paper.
 */
const LETTERS = [
  // d: bowl and tall stem
  "M11 72a27 27 0 1 0 54 0a27 27 0 1 0-54 0M65 12V99",
  // e: bar, then the bowl round to the bottom right
  "M71 72H125A27 27 0 1 0 118.7 89.4",
  // a: bowl and stem
  "M133 72a27 27 0 1 0 54 0a27 27 0 1 0-54 0M187 45V99",
  // a: the same, closing the word
  "M195 72a27 27 0 1 0 54 0a27 27 0 1 0-54 0M249 45V99",
];

function Wordmark() {
  return (
    <svg className="bcard__mark" viewBox="0 4 262 108" aria-hidden="true">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {LETTERS.map((d) => (
          <g key={d}>
            <path d={d} className="bcard__cut" strokeWidth="19" />
            <path d={d} className="bcard__ink" strokeWidth="15" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/**
 * DEAA®'s business card, after the reference: a matte black card with
 * the white "deaa" logo, and under it "Better Call DEAA" and the number in
 * small type; only the QR code on the back. It floats at an angle over its
 * shadow; pressing it (mouse, touch or keyboard) turns it over smoothly.
 */
export function BusinessCard({ t, qr, cursor }: { t: Dictionary["contact"]["card"]; qr: QrMatrix; cursor: string }) {
  const [turns, setTurns] = useState(0);
  const ref = useRef<HTMLButtonElement>(null);
  const back = turns % 2 === 1;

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
    <div className="bcard-stage">
      <span className="bcard__shadow" aria-hidden="true" />
      <button
        ref={ref}
        type="button"
        className="bcard bcard--main"
        aria-pressed={back}
        data-cursor={cursor}
        onClick={() => setTurns((n) => n + 1)}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        <span className="sr-only">{t.label}</span>
        <span className="bcard__lift" data-lift={turns === 0 ? "none" : turns % 2} aria-hidden="true">
          <span className="bcard__spin" style={{ "--turn": turns } as React.CSSProperties}>
            <span className="bcard__face bcard__front">
              <span className="bcard__brand latin">
                <Wordmark />
                <span className="sr-only">{site.name}</span>
                <span className="bcard__tagline">{t.tagline}</span>
                <span className="bcard__number">{site.whatsappNumber.replace("+", "00")}</span>
              </span>
            </span>
            <span className="bcard__face bcard__back">
              <Qr qr={qr} />
            </span>
          </span>
        </span>
      </button>
      <p className="bcard__hint" aria-hidden="true">
        {t.hint}
      </p>
    </div>
  );
}
