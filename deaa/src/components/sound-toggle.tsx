"use client";

import { useSyncExternalStore } from "react";
import { setSound, soundOn } from "@/lib/sound";

function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-uisound"] });
  return () => mo.disconnect();
}

/** The speaker button: interface sounds on or off (off by default). */
export function SoundToggle({ label, className, text }: { label: string; className?: string; text?: string }) {
  const on = useSyncExternalStore(subscribe, soundOn, () => false);
  return (
    <button type="button" className={className} aria-pressed={on} onClick={() => setSound(!on)} data-sound-toggle={on ? "on" : "off"}>
      <span className="sr-only">{label}</span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
        {on ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
      </svg>
      {text && (
        <span className="navword" aria-hidden="true">
          {text}
        </span>
      )}
    </button>
  );
}
