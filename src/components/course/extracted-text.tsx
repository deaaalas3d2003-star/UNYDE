"use client";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Page = { number: number; heading: string | null; text: string };

/** PDFs break lines mid-sentence; join a line with the next unless it ends a sentence. */
function reflow(text: string) {
  return text.replace(/([^.!?:؟。\n])\n(?=[^\n•\-*\d])/g, "$1 ");
}

function highlight(text: string, q: string) {
  if (!q) return text;
  const parts: React.ReactNode[] = [];
  const lower = text.toLocaleLowerCase();
  const needle = q.toLocaleLowerCase();
  let i = 0;
  let k = 0;
  while (true) {
    const at = lower.indexOf(needle, i);
    if (at === -1) break;
    parts.push(text.slice(i, at));
    parts.push(<mark key={k++} className="rounded bg-warning-soft px-0.5 text-foreground">{text.slice(at, at + needle.length)}</mark>);
    i = at + needle.length;
  }
  parts.push(text.slice(i));
  return parts;
}

/** Extracted text per page/slide/section, searchable, with stable anchors (#loc-N) for citations. */
export function ExtractedText({ pages, unit, focus }: { pages: Page[]; unit: "page" | "slide" | "section"; focus: number | null }) {
  const t = useTranslations("course.viewer");
  const [q, setQ] = useState("");
  const query = q.trim();
  const matches = useMemo(
    () => (query.length >= 2 ? pages.filter((p) => p.text.toLocaleLowerCase().includes(query.toLocaleLowerCase()) || (p.heading ?? "").toLocaleLowerCase().includes(query.toLocaleLowerCase())) : pages),
    [pages, query],
  );

  useEffect(() => {
    if (focus == null) return;
    const el = document.getElementById(`loc-${focus}`);
    if (el) {
      el.scrollIntoView({ block: "start" });
      el.focus({ preventScroll: true });
    }
  }, [focus]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchText")}
          className="ps-9"
        />
      </div>
      {query.length >= 2 ? (
        <p className="text-sm text-muted" role="status">{t("matches", { count: matches.length })}</p>
      ) : null}
      <ol className="space-y-3">
        {matches.map((p) => (
          <li
            key={p.number}
            id={`loc-${p.number}`}
            tabIndex={-1}
            className={cn(
              "scroll-mt-24 rounded-lg border bg-surface p-4 outline-none",
              focus === p.number ? "border-primary ring-2 ring-primary/30" : "border-border",
            )}
          >
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <span className="text-xs font-semibold text-primary">{t(`location.${unit}`, { n: p.number })}</span>
              {p.heading ? <span className="truncate text-xs text-muted" dir="auto">{p.heading}</span> : null}
            </div>
            <p className="whitespace-pre-wrap text-sm leading-7" dir="auto">{highlight(reflow(p.text), query.length >= 2 ? query : "")}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
