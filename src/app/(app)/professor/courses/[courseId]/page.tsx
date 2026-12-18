import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { professorManagesCourse } from "@/lib/academic/queries";
import { courseInsights, MIN_COHORT } from "@/lib/analytics";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, EmptyState, PageHeader, Progress, StatCard } from "@/components/ui/misc";
import { pickName } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("professor.analytics");
  return { title: t("title") };
}

export default async function CourseInsights({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const user = await requireUser({ roles: ["professor", "admin"] });
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) notFound();
  if (user.role === "professor" && !(await professorManagesCourse(user.id, courseId))) notFound();
  const course = await db.query.courses.findFirst({ where: eq(schema.courses.id, courseId) });
  if (!course) notFound();
  const t = await getTranslations("professor");
  const tp = await getTranslations("practice");
  const locale = await getLocale();
  const nf = new Intl.NumberFormat(locale);
  const data = await courseInsights(course.id);

  return (
    <div className="space-y-6">
      <Link href={user.role === "admin" ? "/admin" : "/professor"} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="rtl-flip size-4" aria-hidden />
        {t("dashboard.title")}
      </Link>
      <PageHeader title={t("analytics.title")} description={`${course.code} · ${pickName(course, locale)}`} />
      <Alert tone="info" title={<span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4" aria-hidden />{t("analytics.privacy", { min: MIN_COHORT })}</span>} />

      {!data.enough ? (
        <EmptyState title={t("analytics.notEnough")} description={t("analytics.notEnoughBody", { min: MIN_COHORT })} />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label={t("analytics.students")} value={nf.format(data.students)} />
            <StatCard label={t("analytics.questions")} value={data.questions == null ? "—" : nf.format(data.questions)} />
            <StatCard label={t("analytics.unanswered")} value={data.unansweredPct == null ? "—" : `${nf.format(data.unansweredPct)}%`} hint={t("analytics.unansweredHint")} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t("analytics.topTopics")}</CardTitle>
                <CardDescription>{t("analytics.topicsHint")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.topics.length === 0 ? <p className="text-sm text-muted">{t("analytics.noRows")}</p> : (
                  <ol className="space-y-2">
                    {data.topics.map((row) => (
                      <li key={row.topic} className="flex items-center justify-between gap-3 text-sm">
                        <span dir="auto" className="min-w-0 truncate">{row.topic}</span>
                        <span className="shrink-0 text-muted">{nf.format(row.n)}</span>
                      </li>
                    ))}
                  </ol>
                )}
                <p className="text-xs text-muted">{t("analytics.otherSuppressed")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>{t("analytics.practice")}</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {data.practice.length === 0 ? <p className="text-sm text-muted">{t("analytics.noRows")}</p> : data.practice.map((row) => {
                  const label = row.chapter == null ? t("analytics.general") : tp("chapter", { n: row.chapter });
                  return (
                    <div key={String(row.chapter)} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>{label}</span>
                        <span className="text-muted">{nf.format(row.pct)}% · {t("analytics.practiceAnswers", { count: row.n })}</span>
                      </div>
                      <Progress value={row.pct} label={label} />
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
