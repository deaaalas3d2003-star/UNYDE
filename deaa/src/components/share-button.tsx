"use client";

import { site } from "@/config/site";
import { copyText } from "@/lib/clipboard";
import { toast } from "./toaster";

/** Opens the phone's share sheet; elsewhere copies the link and confirms. */
export function ShareButton({ label, copied, className }: { label: string; copied: string; className?: string }) {
  async function onShare() {
    const url = window.location.origin + window.location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title: site.brand, text: site.statement, url });
        return;
      } catch (err) {
        if ((err as DOMException)?.name === "AbortError") return;
      }
    }
    if (await copyText(url)) toast(copied);
  }
  return (
    <button type="button" className={className} onClick={onShare} data-magnet>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M12 15V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
      </svg>
      {label}
    </button>
  );
}
