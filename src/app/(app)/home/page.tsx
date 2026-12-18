import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { BookOpenCheck, CheckCircle2, CircleDot, Clock, Lock } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getPlanView, getStudentProfile } from "@/lib/academic/queries";
import { CourseCard } from "@/components/academic/course-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, EmptyState, Progress, StatCard } from "@/components/ui/misc";
import { getLocale } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("common.nav");
  return { title: t("home") };
}

export default async function StudentHome() {
  const user = await requireUser({ roles: ["student"] });
  const t = await getTranslations("student");
  const tc = await getTranslations("common");
  const locale = await getLocale();
  const profile = await getStudentProfile(user.id);
  const view = profile?.planId ? await getPlanView(profile.planId, user.id) : null;

  if (!view) {
    return <EmptyState title={t("home.noPlan")} action={<Button asChild><Link href="/onboarding">{tc("actions.continue")}</Link></Button>} />;
  }
  const { progress, courses, plan } = view;
  const available = courses.filter((c) => c.evaluation.state === "available");
  const inProgress = courses.filter((c) => c.evaluation.state === "in_progress");
  const hasSelfReported = courses.some((c) => c.record?.source === "self_reported");
  const nf = new Intl.NumberFormat(locale);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("home.greeting", { name: user.name.split(" ")[0] })}</h1>
          <p className="text-sm text-muted">{t("home.subtitle")}</p>
        </div>
        {plan.isDemo ? <Badge tone="warning" className="self-start">{tc("demo.badge")}</Badge> : null}
      </div>

      <section aria-labelledby="progress-h" className="rounded-xl border border-border bg-surface p-5 shadow-card">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="progress-h" className="font-semibold">{t("home.progress")}</h2>
          <span className="text-sm text-muted">
            {t("home.progressValue", { done: nf.format(progress.completedCredits), total: nf.format(progress.totalCredits) })}
          </span>
        </div>
        <Progress value={progress.percent} label={t("home.progress")} className="h-3" />
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label={t("home.completed")} value={nf.format(progress.completedCourses)} icon={<CheckCircle2 className="text-success" />} />
          <StatCard label={t("home.available")} value={nf.format(progress.availableCourses)} icon={<CircleDot className="text-primary" />} />
          <StatCard label={t("home.locked")} value={nf.format(progress.lockedCourses)} icon={<Lock />} />
          <StatCard label={t("home.remaining")} value={nf.format(progress.remainingCredits)} icon={<Clock />} />
        </div>
      </section>

      {hasSelfReported ? (
        <Alert tone="info">
          {t("home.unverifiedNotice")} <Link href="/profile">{tc("nav.profile")}</Link>
        </Alert>
      ) : null}

      {inProgress.length > 0 ? (
        <section className="space-y-3">
          <h2 className="font-semibold">{t("home.inProgress")}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {inProgress.map((c) => <CourseCard key={c.id} course={c} state="in_progress" href={`/courses/${c.id}`} />)}
          </div>
        </section>
      ) : null}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{t("home.availableCourses")}</h2>
          <Button asChild variant="ghost" size="sm"><Link href="/plan">{t("home.openPlan")}</Link></Button>
        </div>
        {available.length === 0 ? (
          <EmptyState icon={<BookOpenCheck />} title={t("home.noAvailable")} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {available.map((c) => <CourseCard key={c.id} course={c} state="available" href={`/courses/${c.id}`} />)}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">{t("home.continueLearning")}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {courses.filter((c) => c.evaluation.state === "completed").slice(0, 6).map((c) => (
            <CourseCard key={c.id} course={c} state="completed" href={`/courses/${c.id}`} />
          ))}
        </div>
      </section>
    </div>
  );
}
