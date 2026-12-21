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
 * DEAA®'s business card, after the reference: black textured board,
 * the name set large and pressed into the paper, the line "Better Call
 * DEAA" and the number along the top edge, and only a QR code on the back.
 * It floats at an angle with a second card behind it; pressing it (mouse,
 * touch or keyboard) spins it half a turn, always in the same direction,
 * with a small lift. The mouse tilts it a little and moves the light.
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
      {/* The second card, lying behind, shows its back. */}
      <div className="bcard bcard--behind" aria-hidden="true">
        <span className="bcard__face bcard__back">
          <Qr qr={qr} />
        </span>
      </div>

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
              <span className="bcard__lines latin">
                <span>{t.tagline}</span>
                <span>{site.whatsappDisplay}</span>
              </span>
              <span className="bcard__name latin">{site.name}</span>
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
