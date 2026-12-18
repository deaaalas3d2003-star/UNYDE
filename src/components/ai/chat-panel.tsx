"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowUp, BookOpenText, Copy, FileSearch, Globe2, Loader2, Plus, SearchX, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { Citation } from "@/db/schema";
import { RichText } from "@/components/ai/rich-text";
import { ReportButton } from "@/components/report-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea, Select } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export type ChatMessageView = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations: Citation[];
  outcome: "answered" | "not_found" | "general" | "demo" | "error" | null;
  mode: "grounded" | "general";
  pending?: boolean;
};

type Props = {
  courseId: string;
  threadId: string | null;
  initialMessages: ChatMessageView[];
  remaining: number;
  limit: number;
  liveAI: boolean;
};

const MAX = 2000;

export function ChatPanel({ courseId, threadId: initialThread, initialMessages, remaining: initialRemaining, limit, liveAI }: Props) {
  const t = useTranslations("ai");
  const [messages, setMessages] = useState<ChatMessageView[]>(initialMessages);
  const [threadId, setThreadId] = useState(initialThread);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"grounded" | "general">("grounded");
  const [language, setLanguage] = useState<"auto" | "ar" | "en">("auto");
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(initialRemaining);
  const [notice, setNotice] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const router = useRouter();

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages]);

  async function send(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    if (q.length > MAX) return setNotice(t("tooLong", { max: MAX }));
    setNotice(null);
    setBusy(true);
    setInput("");
    const userMsg: ChatMessageView = { id: `u-${Date.now()}`, role: "user", content: q, citations: [], outcome: null, mode };
    const pendingId = `a-${Date.now()}`;
    setMessages((m) => [...m, userMsg, { id: pendingId, role: "assistant", content: "", citations: [], outcome: null, mode, pending: true }]);
    const update = (patch: Partial<ChatMessageView>) =>
      setMessages((m) => m.map((x) => (x.id === pendingId ? { ...x, ...patch } : x)));
    const fail = (msg: string) => {
      setMessages((m) => m.filter((x) => x.id !== pendingId && x.id !== userMsg.id));
      setInput(q);
      setNotice(msg);
    };

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetch(`/api/courses/${courseId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId, question: q, mode, language }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}));
        if (err.error === "quota") {
          setRemaining(0);
          return fail(t("quotaReached", { limit: err.limit ?? limit }));
        }
        if (err.error === "rate_limited") return fail(t("rateLimited"));
        if (err.error === "general_unavailable") return fail(t("demo.generalUnavailable"));
        return fail(t("error"));
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let streamed = "";
      let newThread = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const ev = JSON.parse(line);
          if (ev.type === "thread") {
            newThread = ev.threadId !== threadId;
            setThreadId(ev.threadId);
            const url = new URL(window.location.href);
            url.searchParams.set("thread", ev.threadId);
            window.history.replaceState(null, "", url);
          } else if (ev.type === "delta") {
            streamed += ev.text;
            update({ content: streamed });
          } else if (ev.type === "final") {
            update({ id: ev.messageId, content: ev.content, citations: ev.citations, outcome: ev.outcome, pending: false });
            setRemaining(ev.remaining);
            // Refresh the server-rendered history list (client state is kept).
            if (newThread) router.refresh();
          } else if (ev.type === "error") {
            if (ev.error === "quota") return fail(t("quotaReached", { limit: ev.limit ?? limit }));
            return fail(t("error"));
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") fail(t("error"));
      else update({ pending: false, outcome: "error" });
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  const suggestions = [t("suggestions.summary"), t("suggestions.define"), t("suggestions.explain")];

  return (
    <div className="flex min-h-[60vh] flex-col rounded-xl border border-border bg-surface">
      {!liveAI ? (
        <div className="border-b border-border px-4 py-2.5">
          <p className="flex items-start gap-2 text-xs text-muted">
            <Badge tone="warning" className="shrink-0">{t("demo.badge")}</Badge>
            <span>{t("demo.banner")}</span>
          </p>
        </div>
      ) : null}

      <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6" aria-live="polite" aria-busy={busy}>
        {messages.length === 0 ? (
          <div className="mx-auto max-w-md space-y-5 py-8 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-full bg-primary-soft text-primary">
              <Sparkles className="size-5" aria-hidden />
            </div>
            <p className="text-sm text-muted">{t("intro")}</p>
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted">{t("suggestions.title")}</p>
              <div className="flex flex-col gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-lg border border-border px-3 py-2 text-start text-sm transition hover:border-primary/50 hover:bg-primary-soft/40"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((m) => <MessageBubble key={m.id} m={m} courseId={courseId} />)
        )}
        <div ref={endRef} />
      </div>

      <div className="space-y-2 border-t border-border p-3 sm:p-4">
        {notice ? <Alert tone="warning">{notice}</Alert> : null}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="space-y-2"
        >
          <div className="relative">
            <label htmlFor="chat-input" className="sr-only">{t("placeholder")}</label>
            <Textarea
              id="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send(input);
                }
              }}
              rows={2}
              maxLength={MAX}
              dir="auto"
              placeholder={t("placeholder")}
              className="resize-none pe-14"
              disabled={remaining <= 0}
            />
            {busy ? (
              <Button type="button" size="icon" variant="secondary" className="absolute end-2 bottom-2 size-9" onClick={() => abortRef.current?.abort()} aria-label={t("stop")}>
                <Loader2 className="animate-spin" aria-hidden />
              </Button>
            ) : (
              <Button type="submit" size="icon" className="absolute end-2 bottom-2 size-9" disabled={!input.trim() || remaining <= 0} aria-label={t("send")}>
                <ArrowUp aria-hidden />
              </Button>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <div role="radiogroup" aria-label={t("modes.label")} className="inline-flex rounded-md border border-border p-0.5">
                {(["grounded", "general"] as const).map((md) => {
                  const disabled = md === "general" && !liveAI;
                  return (
                    <button
                      key={md}
                      type="button"
                      role="radio"
                      aria-checked={mode === md}
                      disabled={disabled}
                      title={disabled ? t("demo.generalUnavailable") : t(`modes.${md}Hint`)}
                      onClick={() => setMode(md)}
                      className={cn(
                        "flex items-center gap-1.5 rounded px-2.5 py-1 font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
                        mode === md ? (md === "general" ? "bg-warning-soft text-warning" : "bg-primary-soft text-primary") : "text-muted hover:text-foreground",
                      )}
                    >
                      {md === "grounded" ? <BookOpenText className="size-3.5" aria-hidden /> : <Globe2 className="size-3.5" aria-hidden />}
                      {t(`modes.${md}`)}
                    </button>
                  );
                })}
              </div>
              <label className="sr-only" htmlFor="chat-lang">{t("language.label")}</label>
              <Select id="chat-lang" value={language} onChange={(e) => setLanguage(e.target.value as typeof language)} className="h-8 w-auto py-0 text-xs">
                <option value="auto">{t("language.auto")}</option>
                <option value="ar">{t("language.ar")}</option>
                <option value="en">{t("language.en")}</option>
              </Select>
            </div>
            <span className="text-muted" aria-live="polite">{t("remaining", { count: remaining })}</span>
          </div>
          {mode === "general" ? <p className="text-xs text-warning">{t("modes.generalHint")}</p> : null}
          <p className="text-[11px] text-muted">{t("disclaimer")}</p>
        </form>
      </div>
    </div>
  );
}

function MessageBubble({ m, courseId }: { m: ChatMessageView; courseId: string }) {
  const t = useTranslations("ai");
  if (m.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-ee-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground">
          <span className="sr-only">{t("you")}: </span>
          <p className="whitespace-pre-wrap" dir="auto">{m.content}</p>
        </div>
      </div>
    );
  }

  const sourceHref = (c: Citation) => `/courses/${courseId}/materials/${c.materialId}?loc=${c.pageNumber}#loc-${c.pageNumber}`;
  const loc = (c: Citation) => t(`location.${c.locationUnit}`, { n: c.pageNumber });

  let body: React.ReactNode;
  if (m.pending && !m.content) {
    body = (
      <p className="flex items-center gap-2 text-sm text-muted">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        {t("thinking")}
      </p>
    );
  } else if (m.outcome === "not_found") {
    body = (
      <div className="flex gap-3">
        <SearchX className="mt-0.5 size-5 shrink-0 text-muted" aria-hidden />
        <div className="space-y-1">
          <p className="font-medium">{t("notFound.title")}</p>
          <p className="text-sm text-muted">{t("notFound.body")}</p>
        </div>
      </div>
    );
  } else if (m.outcome === "demo") {
    body = (
      <div className="space-y-3">
        <Badge tone="warning">{t("demo.badge")}</Badge>
        <p className="text-sm text-muted">{m.mode === "general" ? t("demo.generalUnavailable") : t("demo.notice")}</p>
        <ol className="space-y-2">
          {m.citations.map((c, i) => (
            <li key={c.chunkId} className="rounded-lg border border-border bg-background p-3 text-sm">
              <Link href={sourceHref(c)} className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-primary hover:underline">
                <FileSearch className="size-3.5" aria-hidden />
                [{i + 1}] {c.materialTitle} · {loc(c)}
              </Link>
              <p className="leading-6 text-muted" dir="auto">{c.quote}</p>
            </li>
          ))}
        </ol>
      </div>
    );
  } else if (m.outcome === "error" && !m.content) {
    body = <p className="text-sm text-muted">{t("refused")}</p>;
  } else {
    body = (
      <div className="space-y-3 text-sm" dir="auto">
        {m.outcome === "general" || m.mode === "general" ? (
          <div className="space-y-1">
            <Badge tone="warning"><Globe2 aria-hidden />{t("generalBadge")}</Badge>
          </div>
        ) : null}
        <RichText
          text={m.content}
          renderCitation={(n, key) => {
            const c = m.citations[n - 1];
            if (!c) return null;
            return (
              <Link
                key={key}
                href={sourceHref(c)}
                className="mx-0.5 inline-flex -translate-y-0.5 items-center rounded bg-primary-soft px-1.5 text-[11px] font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
                aria-label={t("openSource", { title: c.materialTitle, location: loc(c) })}
                title={`${c.materialTitle} · ${loc(c)}`}
              >
                {n}
              </Link>
            );
          }}
        />
        {m.outcome === "general" ? <p className="text-xs text-muted">{t("generalNotice")}</p> : null}
        {m.citations.length > 0 && m.outcome === "answered" ? (
          <div className="space-y-1.5 border-t border-border pt-3">
            <p className="text-xs font-semibold text-muted">{t("sources")}</p>
            <ol className="space-y-1">
              {m.citations.map((c, i) => (
                <li key={c.chunkId}>
                  <Link href={sourceHref(c)} className="flex items-baseline gap-2 text-xs hover:underline">
                    <span className="font-semibold text-primary">[{i + 1}]</span>
                    <span>{c.materialTitle}</span>
                    <span className="text-muted">· {loc(c)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="group flex gap-3">
      <div className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
        <Sparkles className="size-4" aria-hidden />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-xs font-medium text-muted">{t("assistant")}</p>
        <div className="rounded-2xl rounded-ss-sm border border-border bg-background px-4 py-3">{body}</div>
        {!m.pending && m.content && !m.id.startsWith("a-") ? (
          <div className="flex gap-1 opacity-70 transition group-hover:opacity-100">
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label={t("copy")}
              title={t("copy")}
              onClick={() => navigator.clipboard.writeText(m.content.replace(/\[\d+\]/g, "")).then(() => toast.success(t("copied")))}
            >
              <Copy className="size-3.5" aria-hidden />
            </Button>
            <ReportButton targetType="chat_message" targetId={m.id} iconOnly />
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function NewChatButton({ courseId }: { courseId: string }) {
  const t = useTranslations("ai");
  return (
    <Button asChild variant="secondary" size="sm">
      <Link href={`/courses/${courseId}/chat?new=1`}>
        <Plus aria-hidden />
        {t("newChat")}
      </Link>
    </Button>
  );
}
