import Link from "next/link";
import { and, eq, sql } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { BarChart3, BookOpen, FileText, Plus } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, EmptyState, PageHeader } from "@/components/ui/misc";
import { pickName } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("professor.dashboard");
  return { title: t("title") };
}

export default async function ProfessorHome() {
  const user = await requireUser({ roles: ["professor"] });
  const t = await getTranslations("professor");
  const locale = await getLocale();
  const profile = await db.query.professorProfiles.findFirst({ where: eq(schema.professorProfiles.userId, user.id) });
  const verified = profile?.verificationStatus === "verified";
  const courses = verified
    ? await db
        .select({
          id: schema.courses.id,
          code: schema.courses.code,
          nameAr: schema.courses.nameAr,
          nameEn: schema.courses.nameEn,
          isDemo: schema.courses.isDemo,
          pending: sql<number>`(SELECT count(*)::int FROM materials m WHERE m.course_id = ${schema.courses.id} AND m.uploader_id = ${user.id} AND m.status = 'pending')`,
        })
        .from(schema.courseClaims)
        .innerJoin(schema.courses, eq(schema.courses.id, schema.courseClaims.courseId))
        .where(and(eq(schema.courseClaims.professorId, user.id), eq(schema.courseClaims.status, "approved")))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("dashboard.title")}
        description={t("dashboard.subtitle")}
        eyebrow={verified ? <Badge tone="success">{t("verification.verified")}</Badge> : undefined}
        actions={verified ? <Button asChild size="sm"><Link href="/professor/claims"><Plus aria-hidden />{t("dashboard.claimCourse")}</Link></Button> : undefined}
      />
      {profile?.verificationStatus === "pending" ? <Alert tone="warning">{t("verification.pending")}</Alert> : null}
      {profile?.verificationStatus === "rejected" ? <Alert tone="danger">{t("verification.rejected", { note: profile.reviewNote ?? "" })}</Alert> : null}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-muted">{t("dashboard.myCourses")}</h2>
        {courses.length === 0 ? (
          <EmptyState
            icon={<BookOpen />}
            title={t("dashboard.noCourses")}
            description={verified ? t("dashboard.noCoursesHint") : undefined}
            action={verified ? <Button asChild size="sm"><Link href="/professor/claims">{t("dashboard.claimCourse")}</Link></Button> : undefined}
          />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {courses.map((c) => (
              <li key={c.id} className="space-y-3 rounded-xl border border-border bg-surface p-4 shadow-card">
                <div>
                  <p className="font-mono text-xs text-muted" dir="ltr">{c.code}</p>
                  <p className="font-semibold">{pickName(c, locale)}</p>
                  <p className="text-xs text-muted">{t("dashboard.pendingMaterials", { count: c.pending })}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="secondary"><Link href={`/courses/${c.id}`}><BookOpen aria-hidden />{t("dashboard.openCourse")}</Link></Button>
                  <Button asChild size="sm" variant="secondary"><Link href={`/courses/${c.id}/materials`}><FileText aria-hidden />{t("dashboard.materials")}</Link></Button>
                  <Button asChild size="sm"><Link href={`/professor/courses/${c.id}`}><BarChart3 aria-hidden />{t("dashboard.insights")}</Link></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
