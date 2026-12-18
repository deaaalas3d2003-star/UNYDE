import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CheckCircle2, XCircle } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getCourseForUser } from "@/lib/courses/queries";
import { listPracticeQuestions, practiceStats } from "@/lib/practice/service";
import { features } from "@/lib/env";
import { GeneratePanel, PracticeRunner } from "@/components/practice/practice-runner";
import { StatCard } from "@/components/ui/misc";

export async function generateMetadata() {
  const t = await getTranslations("practice");
  return { title: t("title") };
}

export default async function PracticePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const user = await requireUser({ roles: ["student"] });
  const course = await getCourseForUser(user, courseId);
  if (!course) notFound();
  const t = await getTranslations("practice");
  const locale = (await getLocale()) as "ar" | "en";
  const nf = new Intl.NumberFormat(locale);

  const questions = await listPracticeQuestions(course.id, user.id);
  const stats = await practiceStats(course.id, user.id);
  const chapters = [...new Set(questions.map((q) => q.chapter).filter((c): c is number => c != null))].sort((a, b) => a - b);
  const accuracy = stats.attempts ? Math.round((stats.correct / stats.attempts) * 100) : null;
  const weak = stats.byChapter
    .filter((c) => c.chapter != null && c.attempts >= 2)
    .map((c) => ({ ...c, pct: Math.round((c.correct / c.attempts) * 100) }))
    .filter((c) => c.pct < 70)
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 3);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0 space-y-3">
        <p className="text-sm text-muted">{t("subtitle")}</p>
        <PracticeRunner courseId={course.id} questions={questions.map((q) => ({ ...q, mine: undefined }))} />
      </div>
      <aside className="space-y-4">
        <section className="space-y-3" aria-labelledby="stats-h">
          <h2 id="stats-h" className="text-sm font-semibold">{t("stats.title")}</h2>
          <div className="grid grid-cols-2 gap-2">
            <StatCard label={t("stats.attempts")} value={nf.format(stats.attempts)} />
            <StatCard label={t("stats.accuracy")} value={accuracy == null ? "—" : `${nf.format(accuracy)}%`} />
          </div>
          {weak.length ? (
            <div className="rounded-lg border border-warning/30 bg-warning-soft/40 p-3 text-sm">
              <p className="font-medium">{t("stats.weak")}</p>
              <p className="mb-1 text-xs text-muted">{t("stats.weakHint")}</p>
              <ul className="space-y-0.5">
                {weak.map((w) => (
                  <li key={w.chapter} className="flex justify-between"><span>{t("chapter", { n: w.chapter! })}</span><span>{nf.format(w.pct)}%</span></li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted">{t("stats.recent")}</p>
            {stats.recent.length === 0 ? (
              <p className="text-sm text-muted">{t("stats.none")}</p>
            ) : (
              <ul className="space-y-1.5">
                {stats.recent.map((r) => (
                  <li key={r.id} className="flex items-start gap-2 text-sm">
                    {r.isCorrect ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-label={t("correct")} /> : <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-label={t("incorrect")} />}
                    <span className="line-clamp-2" dir="auto">{r.prompt}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
        <GeneratePanel courseId={course.id} chapters={chapters} liveAI={features.liveAI} locale={locale} />
      </aside>
    </div>
  );
}
