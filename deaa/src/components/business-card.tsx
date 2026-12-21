"use client";

import { useId, useRef, useState } from "react";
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

/** The DEAA wordmark: geometric letters, the D cut at the corner, the A's open like a Λ. */
function Wordmark({ id }: { id: string }) {
  return (
    <svg className="bcard__mark" viewBox="0 0 396 100" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-m`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#fbfbfa" />
          <stop offset="0.38" stopColor="#c9c9c7" />
          <stop offset="0.52" stopColor="#8d8d8b" />
          <stop offset="0.7" stopColor="#e4e4e2" />
          <stop offset="1" stopColor="#9a9a98" />
        </linearGradient>
      </defs>
      <g fill={`url(#${id}-m)`}>
        {/* D: stem and bowl, with the top-left corner cut away */}
        <path
          fillRule="evenodd"
          d="M0 100V30L30 0H60Q100 0 100 50Q100 100 60 100ZM19 81H58Q80 81 80 50Q80 19 58 19H38L19 38Z"
        />
        {/* E */}
        <path d="M116 0H186V19H135V40.5H178V59.5H135V81H186V100H116Z" />
        {/* the two open A's */}
        <path d="M200 100L236 0H256L292 100H271L246 28L221 100Z" />
        <path d="M304 100L340 0H360L396 100H375L350 28L325 100Z" />
      </g>
    </svg>
  );
}

/** Thin silver bevels cut into the corners of the board. */
function Bevels({ side }: { side: "front" | "back" }) {
  return (
    <svg className="bcard__bevels" viewBox="0 0 856 540" preserveAspectRatio="none" aria-hidden="true">
      {side === "front" ? (
        <>
          <path className="bcard__cut" d="M0 250L118 0H150L0 318Z" />
          <path className="bcard__edge" d="M0 250L118 0" />
          <path className="bcard__cut" d="M520 540L856 330V372L588 540Z" />
          <path className="bcard__edge" d="M520 540L856 330" />
        </>
      ) : (
        <>
          <path className="bcard__cut" d="M856 210L760 0H728L856 280Z" />
          <path className="bcard__edge" d="M856 210L760 0" />
          <path className="bcard__cut" d="M856 330L760 540H800L856 420Z" />
          <path className="bcard__edge" d="M856 330L760 540" />
        </>
      )}
    </svg>
  );
}

/**
 * DEAA®'s business card, after the reference: black textured board, a
 * metallic DEAA wordmark pressed into it, "Better Call DEAA" between two
 * rules, the number, and silver bevels in the corners; only the QR code on
 * the back. A second card lies behind, showing its back. Pressing the card
 * (mouse, touch or keyboard) spins it half a turn with a small lift.
 */
export function BusinessCard({ t, qr, cursor }: { t: Dictionary["contact"]["card"]; qr: QrMatrix; cursor: string }) {
  const [turns, setTurns] = useState(0);
  const id = useId().replace(/:/g, "");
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
          <Bevels side="back" />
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
              <Bevels side="front" />
              <span className="bcard__brand latin">
                <Wordmark id={id} />
                <span className="sr-only">{site.name}</span>
                <span className="bcard__tagline">{t.tagline}</span>
                <span className="bcard__number">{site.whatsappNumber.replace("+", "00")}</span>
              </span>
            </span>
            <span className="bcard__face bcard__back">
              <Qr qr={qr} />
              <Bevels side="back" />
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
