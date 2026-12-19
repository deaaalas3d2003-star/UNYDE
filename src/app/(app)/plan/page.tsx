import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/session";
import { getPlanView, getStudentProfile } from "@/lib/academic/queries";
import { PlanBoard, type PlanBoardCourse } from "@/components/academic/plan-board";
import { Alert, PageHeader, Progress } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { redirect } from "next/navigation";

export async function generateMetadata() {
  const t = await getTranslations("student.plan");
  return { title: t("title") };
}

export default async function PlanPage() {
  const user = await requireUser({ roles: ["student"] });
  const t = await getTranslations("student");
  const tc = await getTranslations("common");
  const profile = await getStudentProfile(user.id);
  if (!profile?.planId) redirect("/onboarding");
  const view = (await getPlanView(profile.planId, user.id))!;
  const courses: PlanBoardCourse[] = view.courses.map((c) => ({
    id: c.id,
    code: c.code,
    nameAr: c.nameAr,
    nameEn: c.nameEn,
    creditHours: c.creditHours,
    category: c.category,
    requirementType: c.requirementType,
    year: c.recommendedYear,
    semester: c.recommendedSemester,
    state: c.evaluation.state,
    source: c.record?.source ?? null,
    missing: c.evaluation.missing.map((m) => ({ min: m.minRequired, ids: m.courseIds })),
    coreqs: c.evaluation.corequisites,
  }));
  const groups = view.groups.filter((g) => g.kind === "prerequisite").map((g) => ({ courseId: g.courseId, min: g.minRequired, ids: g.courseIds }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("plan.title")}
        description={t("plan.subtitle")}
        eyebrow={view.plan.isDemo ? <Badge tone="warning">{tc("demo.badge")}</Badge> : <Badge tone="success">{t("plan.verified")}</Badge>}
      />
      {view.plan.isDemo ? <Alert tone="warning">{tc("demo.planNotice")}</Alert> : null}
      {!view.plan.isDemo && view.plan.sourceNote ? <p className="text-xs text-muted">{t("plan.source", { source: view.plan.sourceNote })}</p> : null}
      <div className="rounded-lg border border-border bg-surface p-4">
        <div className="mb-2 flex justify-between text-sm">
          <span className="font-medium">{t("home.progress")}</span>
          <span className="text-muted">{t("home.progressValue", { done: view.progress.completedCredits, total: view.progress.totalCredits })}</span>
        </div>
        <Progress value={view.progress.percent} label={t("home.progress")} />
      </div>
      <PlanBoard courses={courses} groups={groups} />
    </div>
  );
}
