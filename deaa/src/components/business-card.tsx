"use client";

import { useEffect, useRef } from "react";
import { site } from "@/config/site";
import type { Dictionary } from "@/i18n";
import type { QrMatrix } from "@/lib/qr";
import { cardTurn } from "@/lib/card-turn";
import { DeaaMark } from "./deaa-mark";

function Qr({ qr }: { qr: QrMatrix }) {
  return (
    <svg
      className="bcard__qr"
      viewBox={`-2 -2 ${qr.size + 4} ${qr.size + 4}`}
      shapeRendering={qr.real ? "geometricPrecision" : "crispEdges"}
      aria-hidden="true"
      data-real={qr.real}
    >
      <path d={qr.path} fill="currentColor" />
    </svg>
  );
}

/**
 * DEAA®'s business card, after the reference: a matte black card with
 * the white "deaa" logo, and under it "Better Call DEAA" and the number in
 * small type; only the QR code on the back. It floats at an angle over its
 * shadow; a press turns it over smoothly, and it can be turned by hand in
 * 3D (src/lib/card-turn.ts).
 */
export function BusinessCard({ t, qr, cursor }: { t: Dictionary["contact"]["card"]; qr: QrMatrix; cursor: string }) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    return cardTurn(ref.current).stop;
  }, []);

  return (
    <div className="bcard-stage">
      <span className="bcard__shadow" aria-hidden="true" />
      <button
        ref={ref}
        type="button"
        className="bcard bcard--main"
        aria-pressed="false"
        data-cursor={cursor}
      >
        <span className="sr-only">{t.label}</span>
        <span className="bcard__lift" data-lift="none" aria-hidden="true">
          <span className="bcard__spin">
            <span className="bcard__face bcard__front">
              <span className="bcard__sheen" />
              <span className="bcard__brand latin">
                <DeaaMark className="bcard__mark" cut />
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
