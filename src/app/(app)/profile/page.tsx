import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { ShieldCheck } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { env } from "@/lib/env";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, PageHeader } from "@/components/ui/misc";
import { TranscriptForm } from "@/components/profile/transcript-form";
import { pickName } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("student.profile");
  return { title: t("title") };
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-2 border-b border-border py-2.5 text-sm last:border-0">
      <dt className="text-muted">{label}</dt>
      <dd className="text-end">{children}</dd>
    </div>
  );
}

export default async function ProfilePage() {
  const user = await requireUser();
  const t = await getTranslations("student.profile");
  const tc = await getTranslations("common");
  const locale = await getLocale();
  const format = await getFormatter();
  const full = await db.query.user.findFirst({ where: eq(schema.user.id, user.id) });
  const profile = user.role === "student" ? await db.query.studentProfiles.findFirst({ where: eq(schema.studentProfiles.userId, user.id) }) : null;
  const [uni, fac, spec] = await Promise.all([
    profile?.universityId ? db.query.universities.findFirst({ where: eq(schema.universities.id, profile.universityId) }) : null,
    profile?.facultyId ? db.query.faculties.findFirst({ where: eq(schema.faculties.id, profile.facultyId) }) : null,
    profile?.specializationId ? db.query.specializations.findFirst({ where: eq(schema.specializations.id, profile.specializationId) }) : null,
  ]);
  const [{ n: completed }] = profile
    ? await db
        .select({ n: sql<number>`count(*)::int` })
        .from(schema.studentCourses)
        .where(and(eq(schema.studentCourses.userId, user.id), eq(schema.studentCourses.status, "completed")))
    : [{ n: 0 }];
  const lastTranscript = profile
    ? await db.query.transcriptSubmissions.findFirst({
        where: eq(schema.transcriptSubmissions.userId, user.id),
        orderBy: desc(schema.transcriptSubmissions.createdAt),
      })
    : null;
  const vs = profile?.verificationStatus ?? "unverified";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("title")} />
      <Card>
        <CardHeader><CardTitle>{t("account")}</CardTitle></CardHeader>
        <CardContent>
          <dl>
            <Row label={t("name")}>{user.name}</Row>
            {user.username ? <Row label={t("studentId")}><span dir="ltr" className="font-mono">{user.username}</span></Row> : null}
            <Row label={t("email")}>
              <span dir="ltr">{user.email}</span>
              {!full?.emailVerified ? <Badge tone="warning" className="ms-2">{t("emailUnverified")}</Badge> : null}
            </Row>
            <Row label={t("role")}>{tc(`roles.${user.role}`)}</Row>
            {full ? <Row label={t("memberSince")}>{format.dateTime(full.createdAt, { dateStyle: "long" })}</Row> : null}
          </dl>
        </CardContent>
      </Card>

      {profile ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{t("record")}</CardTitle>
              <CardDescription>{t("changeProgram")}</CardDescription>
            </CardHeader>
            <CardContent>
              <dl>
                {uni ? <Row label={t("university")}>{pickName(uni, locale)}{uni.isDemo ? <Badge tone="warning" className="ms-2">{tc("demo.badge")}</Badge> : null}</Row> : null}
                {fac ? <Row label={t("faculty")}>{pickName(fac, locale)}</Row> : null}
                {spec ? <Row label={t("specialization")}>{pickName(spec, locale)}</Row> : null}
                {profile.academicYear ? <Row label={t("year")}>{profile.academicYear}</Row> : null}
                <Row label={t("record")}><Link href="/plan" className="text-primary hover:underline">{t("completedCourses", { count: completed })}</Link></Row>
                <Row label={t("recordStatus")}>
                  <Badge tone={vs === "verified" ? "success" : vs === "pending" ? "warning" : vs === "rejected" ? "danger" : "neutral"}>{tc(`status.${vs === "pending" ? "pending" : vs === "verified" ? "verified" : vs === "rejected" ? "rejected" : "unverified"}`)}</Badge>
                </Row>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><ShieldCheck className="size-5 text-primary" aria-hidden />{t("transcript.title")}</CardTitle>
              <CardDescription>{t("transcript.body")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {vs === "verified" ? <Alert tone="success">{t("transcript.verified")}</Alert> : null}
              {vs === "pending" ? <Alert tone="info">{t("transcript.pending")}</Alert> : null}
              {vs === "unverified" && completed > 0 ? <Alert tone="warning">{t("unverifiedHint")}</Alert> : null}
              {lastTranscript?.status === "rejected" && vs !== "verified" ? (
                <Alert tone="danger">{t("transcript.rejected", { note: lastTranscript.reviewNote ?? "" })}</Alert>
              ) : null}
              {vs !== "pending" ? <TranscriptForm maxMb={env.MAX_UPLOAD_MB} /> : null}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
