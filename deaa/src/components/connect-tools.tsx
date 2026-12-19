"use client";

import { site } from "@/config/site";
import { fill, type Dictionary } from "@/i18n";
import { copyText } from "@/lib/clipboard";
import { toast } from "./toaster";

export function ConnectTools({ t, shareTitle }: { t: Dictionary["connect"]; shareTitle: string }) {
  async function onCopy() {
    const ok = await copyText(site.email);
    toast(ok ? t.copied : fill(t.copyFailed, { email: site.email }));
  }

  async function onShare() {
    const url = window.location.origin + window.location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: site.statement, url });
        return;
      } catch (err) {
        if ((err as DOMException)?.name === "AbortError") return;
      }
    }
    const ok = await copyText(url);
    if (ok) toast(t.shared);
  }

  return (
    <div className="connect__tools">
      <button type="button" className="btn btn--dark" onClick={onCopy}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="9" y="9" width="12" height="12" rx="2.5" />
          <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
        </svg>
        {t.copyEmail}
      </button>
      <a href="/deaa.vcf" download="DEAA.vcf" className="btn btn--ghost">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />
        </svg>
        {t.saveContact}
      </a>
      <button type="button" className="btn btn--ghost" onClick={onShare}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M12 15V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
        </svg>
        {t.share}
      </button>
    </div>
  );
}
