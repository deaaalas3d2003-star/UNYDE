"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CheckCircle2, ChevronLeft, ChevronRight, FileSearch, Loader2, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { toast } from "sonner";
import { checkAnswerAction, generateQuestionsAction, selfAssessAction, type CheckResult } from "@/actions/practice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/input";
import { Alert, EmptyState } from "@/components/ui/misc";
import { ReportButton } from "@/components/report-button";
import { cn } from "@/lib/utils";

export type PracticeQuestionView = {
  id: string;
  type: "mcq" | "true_false" | "short";
  difficulty: "easy" | "medium" | "hard";
  chapter: number | null;
  prompt: string;
  options: string[] | null;
  source: "past_exam" | "professor" | "ai_generated" | "demo";
  sourceLabel: string | null;
};

export function PracticeRunner({ courseId, questions }: { courseId: string; questions: PracticeQuestionView[] }) {
  const t = useTranslations("practice");
  const ta = useTranslations("ai");
  const [chapter, setChapter] = useState<string>("all");
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<Extract<CheckResult, { ok: true }> | null>(null);
  const [assessed, setAssessed] = useState(false);
  const [pending, start] = useTransition();

  const chapters = useMemo(() => [...new Set(questions.map((q) => q.chapter).filter((c): c is number => c != null))].sort((a, b) => a - b), [questions]);
  const list = chapter === "all" ? questions : questions.filter((q) => String(q.chapter) === chapter);
  const q = list[index];

  const reset = (i: number) => {
    setIndex(i);
    setAnswer("");
    setResult(null);
    setAssessed(false);
  };

  if (questions.length === 0) return <EmptyState title={t("empty")} description={t("emptyHint")} />;

  const check = () =>
    start(async () => {
      const res = await checkAnswerAction(q.id, answer);
      if (!res.ok) return void toast.error(t("generate.errors.invalid"));
      setResult(res);
    });

  const optionLabel = (i: number) => String.fromCharCode(65 + i);
  const answerText = (raw: string) =>
    q.type === "mcq" && q.options ? `${optionLabel(Number(raw))}. ${q.options[Number(raw)] ?? ""}` : q.type === "true_false" ? t(raw === "true" ? "true" : "false") : raw;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {chapters.length > 1 ? (
          <div className="flex items-center gap-2">
            <label htmlFor="practice-chapter" className="sr-only">{t("allChapters")}</label>
            <Select id="practice-chapter" value={chapter} onChange={(e) => { setChapter(e.target.value); reset(0); }} className="h-9 w-auto">
              <option value="all">{t("allChapters")}</option>
              {chapters.map((c) => (
                <option key={c} value={c}>{t("chapter", { n: c })}</option>
              ))}
            </Select>
          </div>
        ) : <span />}
        {q ? <span className="text-sm text-muted">{t("question", { n: index + 1, total: list.length })}</span> : null}
      </div>

      {!q ? (
        <div className="space-y-3 rounded-xl border border-border bg-surface p-6 text-center">
          <p className="font-medium">{t("finished")}</p>
          <Button variant="secondary" onClick={() => reset(0)}><RotateCcw aria-hidden />{t("restart")}</Button>
        </div>
      ) : (
        <article className="space-y-5 rounded-xl border border-border bg-surface p-5 sm:p-6" aria-labelledby={`q-${q.id}`}>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="primary">{t(`type.${q.type}`)}</Badge>
            <Badge>{t(`difficulty.${q.difficulty}`)}</Badge>
            {q.chapter ? <Badge tone="outline">{t("chapter", { n: q.chapter })}</Badge> : null}
            <Badge tone={q.source === "ai_generated" || q.source === "demo" ? "warning" : "success"}>
              {q.source === "ai_generated" ? <Sparkles aria-hidden /> : null}
              {q.source === "past_exam" && q.sourceLabel ? `${t("source_label.past_exam")} · ${q.sourceLabel}` : t(`source_label.${q.source}`)}
            </Badge>
          </div>
          <h2 id={`q-${q.id}`} className="text-lg font-medium leading-8" dir="auto">{q.prompt}</h2>

          <fieldset disabled={!!result || pending} className="space-y-2">
            <legend className="sr-only">{t("yourAnswer")}</legend>
            {q.type === "mcq" && q.options ? (
              q.options.map((opt, i) => {
                const isCorrect = result && String(i) === result.correctAnswer;
                const isWrongPick = result && answer === String(i) && !isCorrect;
                return (
                  <label
                    key={i}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition has-[:checked]:border-primary has-[:checked]:bg-primary-soft/50",
                      isCorrect && "border-success bg-success-soft has-[:checked]:border-success has-[:checked]:bg-success-soft",
                      isWrongPick && "border-danger bg-danger-soft has-[:checked]:border-danger has-[:checked]:bg-danger-soft",
                      !result && "hover:border-primary/50",
                      !isCorrect && !isWrongPick && "border-border",
                    )}
                  >
                    <input type="radio" name="answer" value={i} checked={answer === String(i)} onChange={() => setAnswer(String(i))} className="mt-0.5 accent-[var(--color-primary)]" />
                    <span className="font-semibold text-muted" dir="ltr">{optionLabel(i)}</span>
                    <span dir="auto">{opt}</span>
                  </label>
                );
              })
            ) : q.type === "true_false" ? (
              <div className="grid grid-cols-2 gap-2">
                {(["true", "false"] as const).map((v) => (
                  <label
                    key={v}
                    className={cn(
                      "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-border p-3 text-sm font-medium has-[:checked]:border-primary has-[:checked]:bg-primary-soft/50",
                      result && v === result.correctAnswer && "border-success bg-success-soft has-[:checked]:border-success has-[:checked]:bg-success-soft",
                      result && answer === v && v !== result.correctAnswer && "border-danger bg-danger-soft has-[:checked]:border-danger has-[:checked]:bg-danger-soft",
                    )}
                  >
                    <input type="radio" name="answer" value={v} checked={answer === v} onChange={() => setAnswer(v)} className="accent-[var(--color-primary)]" />
                    {t(v)}
                  </label>
                ))}
              </div>
            ) : (
              <div>
                <label htmlFor={`short-${q.id}`} className="sr-only">{t("yourAnswer")}</label>
                <Textarea id={`short-${q.id}`} value={answer} onChange={(e) => setAnswer(e.target.value)} rows={3} maxLength={1000} dir="auto" placeholder={t("shortPlaceholder")} />
              </div>
            )}
          </fieldset>

          {!result ? (
            <Button onClick={check} disabled={!answer.trim() || pending}>
              {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
              {t("check")}
            </Button>
          ) : (
            <div className="space-y-4" aria-live="polite">
              {result.correct === true ? (
                <p className="flex items-center gap-2 font-semibold text-success"><CheckCircle2 className="size-5" aria-hidden />{t("correct")}</p>
              ) : result.correct === false ? (
                <div className="space-y-1">
                  <p className="flex items-center gap-2 font-semibold text-danger"><XCircle className="size-5" aria-hidden />{t("incorrect")}</p>
                  <p className="text-sm">{t("correctAnswerIs", { answer: answerText(result.correctAnswer) })}</p>
                </div>
              ) : (
                <div className="space-y-3 rounded-lg border border-border bg-background p-3">
                  <p className="text-sm"><span className="font-semibold">{t("modelAnswer")}: </span><span dir="auto">{result.correctAnswer}</span></p>
                  {!assessed ? (
                    <div className="space-y-2">
                      <p className="text-sm text-muted">{t("selfAssess")}</p>
                      <div className="flex gap-2">
                        {[true, false].map((ok) => (
                          <Button
                            key={String(ok)}
                            size="sm"
                            variant={ok ? "soft" : "secondary"}
                            onClick={() => start(async () => { await selfAssessAction(q.id, answer, ok); setAssessed(true); })}
                          >
                            {ok ? <CheckCircle2 aria-hidden /> : <XCircle aria-hidden />}
                            {ok ? t("gotIt") : t("missedIt")}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
              <div className="space-y-1">
                <p className="text-sm font-semibold">{t("explanation")}</p>
                <p className="text-sm leading-7 text-muted" dir="auto">{result.explanation}</p>
              </div>
              {result.citations.length > 0 ? (
                <div className="space-y-1">
                  <p className="text-sm font-semibold">{t("source")}</p>
                  {result.citations.map((c) => (
                    <Link
                      key={c.chunkId}
                      href={`/courses/${courseId}/materials/${c.materialId}?loc=${c.pageNumber}#loc-${c.pageNumber}`}
                      className="flex items-center gap-1.5 text-sm text-primary hover:underline"
                    >
                      <FileSearch className="size-4" aria-hidden />
                      {c.materialTitle} · {ta(`location.${c.locationUnit}`, { n: c.pageNumber })}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-border pt-4">
            <Button variant="ghost" size="sm" onClick={() => reset(index - 1)} disabled={index === 0}>
              <ChevronLeft className="rtl-flip" aria-hidden />
              {t("previous")}
            </Button>
            <ReportButton targetType="question" targetId={q.id} iconOnly />
            <Button
              variant={result ? "primary" : "ghost"}
              size="sm"
              onClick={() => reset(index + 1)}
              disabled={!!result && result.correct === null && !assessed}
            >
              {t("next")}
              <ChevronRight className="rtl-flip" aria-hidden />
            </Button>
          </div>
        </article>
      )}
    </div>
  );
}

export function GeneratePanel({ courseId, chapters, liveAI, locale }: { courseId: string; chapters: number[]; liveAI: boolean; locale: "ar" | "en" }) {
  const t = useTranslations("practice.generate");
  const tp = useTranslations("practice");
  const router = useRouter();
  const [chapter, setChapter] = useState("");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <section className="space-y-3 rounded-xl border border-border bg-surface p-4" aria-labelledby="gen-h">
      <div className="flex items-center gap-2">
        <Sparkles className="size-4 text-primary" aria-hidden />
        <h2 id="gen-h" className="text-sm font-semibold">{t("title")}</h2>
      </div>
      <p className="text-xs text-muted">{t("description")}</p>
      {!liveAI ? (
        <Alert tone="warning">{t("unavailable")}</Alert>
      ) : (
        <div className="space-y-2">
          {error ? <Alert tone="danger">{t(`errors.${error}` as "errors.failed")}</Alert> : null}
          {chapters.length > 0 ? (
            <Select aria-label={tp("allChapters")} value={chapter} onChange={(e) => setChapter(e.target.value)} className="h-9">
              <option value="">{tp("allChapters")}</option>
              {chapters.map((c) => <option key={c} value={c}>{tp("chapter", { n: c })}</option>)}
            </Select>
          ) : null}
          <Button
            size="sm"
            className="w-full"
            disabled={pending}
            onClick={() =>
              start(async () => {
                setError(null);
                const res = await generateQuestionsAction({ courseId, chapter: chapter || null, language: locale });
                if (res.ok) {
                  toast.success(t("done", { count: res.count }));
                  router.refresh();
                } else setError(res.error);
              })
            }
          >
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles aria-hidden />}
            {pending ? t("generating") : t("button")}
          </Button>
        </div>
      )}
    </section>
  );
}
