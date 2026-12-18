import Link from "next/link";
import { notFound } from "next/navigation";
import { inArray } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { FileText, Sparkles, ClipboardCheck } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { countCoursePractice, getCourseForUser, listCourseMaterials } from "@/lib/courses/queries";
import { getPlanView, getStudentProfile, loadPrereqGroups } from "@/lib/academic/queries";
import { CourseStateBadge } from "@/components/academic/course-state";
import type { CourseState } from "@/lib/academic/engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { pickDesc, pickName } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const user = await requireUser();
  const course = await getCourseForUser(user, courseId);
  if (!course) return {};
  return { title: `${course.code} · ${pickName(course, await getLocale())}` };
}

export default async function CourseOverview({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const user = await requireUser();
  const course = await getCourseForUser(user, courseId);
  if (!course) notFound();
  const locale = await getLocale();
  const t = await getTranslations("course.overview");
  const ts = await getTranslations("student");
  const tt = await getTranslations("course.tabs");

  const groups = await loadPrereqGroups([course.id]);
  const relatedIds = [...new Set(groups.flatMap((g) => g.courseIds))];
  const related = relatedIds.length
    ? await db.select().from(schema.courses).where(inArray(schema.courses.id, relatedIds))
    : [];
  const relatedById = new Map(related.map((c) => [c.id, c]));

  let state: CourseState | null = null;
  let planStates = new Map<string, CourseState>();
  let inPlan = false;
  if (user.role === "student") {
    const profile = await getStudentProfile(user.id);
    const view = profile?.planId ? await getPlanView(profile.planId, user.id) : null;
    const me = view?.courses.find((c) => c.id === course.id);
    inPlan = Boolean(me);
    state = me?.evaluation.state ?? null;
    planStates = new Map(view?.courses.map((c) => [c.id, c.evaluation.state]) ?? []);
  }

  const materials = (await listCourseMaterials(course.id, user.id)).filter((m) => m.status === "approved" && m.visibility === "shared");
  const practice = await countCoursePractice(course.id);
  const description = pickDesc(course, locale);

  const renderGroup = (g: (typeof groups)[number]) => (
    <li key={g.id} className="space-y-1.5">
      {g.courseIds.length > 1 && g.minRequired < g.courseIds.length ? (
        <p className="text-xs text-muted">{ts("plan.requiresAny", { min: g.minRequired })}</p>
      ) : null}
      <ul className="flex flex-wrap gap-2">
        {g.courseIds.map((id) => {
          const c = relatedById.get(id);
          if (!c) return null;
          const st = planStates.get(id);
          return (
            <li key={id}>
              <Link
                href={`/courses/${id}`}
                className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm hover:border-primary/50"
              >
                <span dir="ltr" className="font-mono text-xs text-muted">{c.code}</span>
                <span>{pickName(c, locale)}</span>
                {st === "completed" ? <Badge tone="success">{ts("state.completed")}</Badge> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </li>
  );

  const prereqs = groups.filter((g) => g.kind === "prerequisite");
  const coreqs = groups.filter((g) => g.kind === "corequisite");

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle>{t("about")}</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-sm leading-7">
            {description ? <p>{description}</p> : <p className="text-muted">—</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{t("prerequisites")}</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-sm">
            {prereqs.length === 0 ? <p className="text-muted">{t("noPrerequisites")}</p> : <ul className="space-y-3">{prereqs.map(renderGroup)}</ul>}
            {coreqs.length ? (
              <div className="space-y-2 border-t border-border pt-4">
                <p className="font-medium">{t("corequisites")}</p>
                <ul className="space-y-3">{coreqs.map(renderGroup)}</ul>
              </div>
            ) : null}
          </CardContent>
        </Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <Link href={`/courses/${course.id}/chat`} className="group rounded-lg border border-border bg-surface p-4 transition hover:border-primary/50 hover:shadow-card">
            <Sparkles className="mb-3 size-5 text-primary" aria-hidden />
            <p className="font-medium">{t("askAi")}</p>
          </Link>
          <Link href={`/courses/${course.id}/materials`} className="rounded-lg border border-border bg-surface p-4 transition hover:border-primary/50 hover:shadow-card">
            <FileText className="mb-3 size-5 text-primary" aria-hidden />
            <p className="font-medium">{t("materials")}</p>
            <p className="text-sm text-muted">{t("materialsCount", { count: materials.length })}</p>
          </Link>
          {user.role === "student" ? (
            <Link href={`/courses/${course.id}/practice`} className="rounded-lg border border-border bg-surface p-4 transition hover:border-primary/50 hover:shadow-card">
              <ClipboardCheck className="mb-3 size-5 text-primary" aria-hidden />
              <p className="font-medium">{tt("practice")}</p>
              <p className="text-sm text-muted">{t("questions", { count: practice })}</p>
            </Link>
          ) : null}
        </div>
      </div>
      <aside className="space-y-4">
        {user.role === "student" ? (
          <Card>
            <CardHeader><CardTitle>{t("yourStatus")}</CardTitle></CardHeader>
            <CardContent className="text-sm">
              {inPlan && state ? (
                <div className="space-y-2">
                  <CourseStateBadge state={state} />
                  <p className="text-muted">{ts(`stateHelp.${state}`)}</p>
                  <Button asChild variant="secondary" size="sm"><Link href="/plan">{ts("home.openPlan")}</Link></Button>
                </div>
              ) : (
                <p className="text-muted">{t("notInPlan")}</p>
              )}
            </CardContent>
          </Card>
        ) : null}
        <Card>
          <CardHeader><CardTitle>{t("info")}</CardTitle></CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-y-3 text-sm">
              <dt className="text-muted">{t("code")}</dt>
              <dd dir="ltr" className="text-end font-mono">{course.code}</dd>
              <dt className="text-muted">{t("credits")}</dt>
              <dd className="text-end">{course.creditHours}</dd>
              <dt className="text-muted">{t("category")}</dt>
              <dd className="text-end">{ts(`category.${course.category}`)}</dd>
              {course.level ? (
                <>
                  <dt className="text-muted">{t("level")}</dt>
                  <dd className="text-end">{course.level}</dd>
                </>
              ) : null}
            </dl>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
