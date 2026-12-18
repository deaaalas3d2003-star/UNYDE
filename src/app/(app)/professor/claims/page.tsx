import { asc, desc, eq } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, EmptyState, PageHeader } from "@/components/ui/misc";
import { ClaimForm } from "@/components/professor/claim-form";
import { pickName } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("professor.claims");
  return { title: t("title") };
}

export default async function ClaimsPage() {
  const user = await requireUser({ roles: ["professor"] });
  const t = await getTranslations("professor");
  const tc = await getTranslations("common");
  const locale = await getLocale();
  const format = await getFormatter();
  const profile = await db.query.professorProfiles.findFirst({ where: eq(schema.professorProfiles.userId, user.id) });
  const verified = profile?.verificationStatus === "verified";
  // Courses of the professor's own faculty catalog (falls back to all courses).
  const courses = await db
    .select({ id: schema.courses.id, code: schema.courses.code, nameAr: schema.courses.nameAr, nameEn: schema.courses.nameEn })
    .from(schema.courses)
    .orderBy(asc(schema.courses.code));
  const claims = await db
    .select({ claim: schema.courseClaims, course: { code: schema.courses.code, nameAr: schema.courses.nameAr, nameEn: schema.courses.nameEn } })
    .from(schema.courseClaims)
    .innerJoin(schema.courses, eq(schema.courses.id, schema.courseClaims.courseId))
    .where(eq(schema.courseClaims.professorId, user.id))
    .orderBy(desc(schema.courseClaims.createdAt));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("claims.title")} description={t("claims.subtitle")} />
      {!verified ? <Alert tone="warning">{t("verification.pending")}</Alert> : (
        <Card>
          <CardHeader><CardTitle>{t("claims.new")}</CardTitle></CardHeader>
          <CardContent>
            <ClaimForm courses={courses.map((c) => ({ id: c.id, label: `${c.code} — ${pickName(c, locale)}` }))} />
          </CardContent>
        </Card>
      )}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-muted">{t("claims.mine")}</h2>
        {claims.length === 0 ? <EmptyState title={t("claims.none")} /> : (
          <ul className="space-y-2">
            {claims.map(({ claim, course }) => (
              <li key={claim.id} className="space-y-1 rounded-lg border border-border bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium"><span dir="ltr" className="font-mono text-sm text-muted">{course.code}</span> · {pickName(course, locale)}</p>
                  <Badge tone={claim.status === "approved" ? "success" : claim.status === "pending" ? "warning" : "danger"}>{tc(`status.${claim.status}`)}</Badge>
                </div>
                <p className="text-xs text-muted">{format.dateTime(claim.createdAt, { dateStyle: "medium" })}</p>
                {claim.reviewNote ? <p className="text-sm text-muted">{t("claims.reviewNote", { note: claim.reviewNote })}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
