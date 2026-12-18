import { asc, eq } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { DecisionButton } from "@/components/admin/decision";
import { pickName } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("admin.claims");
  return { title: t("title") };
}

export default async function ClaimsAdmin() {
  await requireUser({ roles: ["admin"] });
  const t = await getTranslations("admin");
  const locale = await getLocale();
  const format = await getFormatter();
  const rows = await db
    .select({
      c: schema.courseClaims,
      course: { code: schema.courses.code, nameAr: schema.courses.nameAr, nameEn: schema.courses.nameEn },
      prof: { name: schema.user.name, email: schema.user.email },
      status: schema.professorProfiles.verificationStatus,
    })
    .from(schema.courseClaims)
    .innerJoin(schema.courses, eq(schema.courses.id, schema.courseClaims.courseId))
    .innerJoin(schema.user, eq(schema.user.id, schema.courseClaims.professorId))
    .leftJoin(schema.professorProfiles, eq(schema.professorProfiles.userId, schema.courseClaims.professorId))
    .where(eq(schema.courseClaims.status, "pending"))
    .orderBy(asc(schema.courseClaims.createdAt));

  return (
    <div className="space-y-6">
      <PageHeader title={t("claims.title")} description={t("claims.subtitle")} />
      {rows.length === 0 ? <EmptyState title={t("claims.empty")} /> : (
        <ul className="space-y-3">
          {rows.map(({ c, course, prof, status }) => (
            <li key={c.id} className="space-y-3 rounded-lg border border-border bg-surface p-4">
              <div className="space-y-1 text-sm">
                <p className="font-semibold"><span dir="ltr" className="font-mono text-muted">{course.code}</span> · {pickName(course, locale)}</p>
                <p>{t("claims.professor")}: {prof.name} (<span dir="ltr">{prof.email}</span>)</p>
                {status !== "verified" ? <Badge tone="warning">{t("claims.unverified")}</Badge> : null}
                <p className="text-xs text-muted">{format.dateTime(c.createdAt, { dateStyle: "medium" })}</p>
              </div>
              <div className="rounded-md bg-surface-2 p-3 text-sm">
                <p className="mb-1 text-xs font-medium text-muted">{t("claims.evidence")}</p>
                <p className="whitespace-pre-wrap" dir="auto">{c.evidence}</p>
              </div>
              <div className="flex gap-2">
                <DecisionButton kind="claim" id={c.id} decision="approved" label={t("decision.approve")} variant="primary" />
                <DecisionButton kind="claim" id={c.id} decision="rejected" label={t("decision.reject")} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
