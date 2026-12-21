"use client";

import { site } from "@/config/site";
import { fill, type Dictionary } from "@/i18n";
import { copyText } from "@/lib/clipboard";
import { toast } from "./toaster";

/** Copy the email address, or download the vCard (/deaa.vcf). */
export function ConnectTools({ t }: { t: Dictionary["contact"] }) {
  async function onCopy() {
    const ok = await copyText(site.email);
    toast(ok ? t.copied : fill(t.copyFailed, { email: site.email }));
  }

  return (
    <div className="tools">
      <button type="button" className="btn" onClick={onCopy}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="9" y="9" width="12" height="12" rx="2.5" />
          <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
        </svg>
        {t.copyEmail}
      </button>
      <a href="/deaa.vcf" download="DEAA.vcf" className="btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />
        </svg>
        {t.saveContact}
      </a>
    </div>
  );
}
