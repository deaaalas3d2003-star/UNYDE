"use client";

import { useState } from "react";

/**
 * Share the site, from the bar: on phones the system share sheet
 * (WhatsApp, Instagram, mail...), elsewhere the link is copied and the
 * button shows a tick and says so.
 */
export function ShareSite({ t }: { t: { label: string; copied: string; title: string } }) {
  const [copied, setCopied] = useState(false);

  const onClick = async () => {
    const url = window.location.origin + "/" + document.documentElement.lang;
    if (navigator.share) {
      try {
        await navigator.share({ title: t.title, url });
      } catch {
        // The visitor closed the sheet: nothing to do.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt(t.label, url);
    }
  };

  return (
    <button
      type="button"
      className="dock__share share"
      onClick={onClick}
      aria-label={copied ? t.copied : t.label}
      title={copied ? t.copied : t.label}
      data-copied={copied || undefined}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {copied ? <path d="m5 12.5 4.5 4.5L19 7.5" /> : <path d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M5 13v6h14v-6" />}
      </svg>
      <span className="sr-only" aria-live="polite">{copied ? t.copied : ""}</span>
    </button>
  );
}
