import { and, asc, eq, inArray } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { signFileUrl } from "@/lib/storage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, EmptyState, PageHeader } from "@/components/ui/misc";
import { DecisionButton } from "@/components/admin/decision";
import { pickName } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("admin.transcripts");
  return { title: t("title") };
}

export default async function TranscriptsAdmin() {
  const admin = await requireUser({ roles: ["admin"] });
  const t = await getTranslations("admin");
  const ts = await getTranslations("student");
  const locale = await getLocale();
  const format = await getFormatter();
  const rows = await db
    .select({ s: schema.transcriptSubmissions, u: { id: schema.user.id, name: schema.user.name, username: schema.user.username } })
    .from(schema.transcriptSubmissions)
    .innerJoin(schema.user, eq(schema.user.id, schema.transcriptSubmissions.userId))
    .where(eq(schema.transcriptSubmissions.status, "pending"))
    .orderBy(asc(schema.transcriptSubmissions.createdAt));
  const userIds = rows.map((r) => r.u.id);
  const records = userIds.length
    ? await db
        .select({ userId: schema.studentCourses.userId, code: schema.courses.code, nameAr: schema.courses.nameAr, nameEn: schema.courses.nameEn, source: schema.studentCourses.source })
        .from(schema.studentCourses)
        .innerJoin(schema.courses, eq(schema.courses.id, schema.studentCourses.courseId))
        .where(and(inArray(schema.studentCourses.userId, userIds), eq(schema.studentCourses.status, "completed")))
        .orderBy(asc(schema.courses.code))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader title={t("transcripts.title")} description={t("transcripts.subtitle")} />
      <Alert tone="info">{t("transcripts.deletedNotice")}</Alert>
      {rows.length === 0 ? <EmptyState title={t("transcripts.empty")} /> : (
        <ul className="space-y-3">
          {rows.map(({ s, u }) => {
            const mine = records.filter((r) => r.userId === u.id);
            return (
              <li key={s.id} className="space-y-3 rounded-lg border border-border bg-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="text-sm">
                    <p className="font-semibold">{u.name}</p>
                    <p className="font-mono text-muted" dir="ltr">{u.username}</p>
                    <p className="text-xs text-muted">{format.dateTime(s.createdAt, { dateStyle: "medium", timeStyle: "short" })}</p>
                  </div>
                  {s.storageKey ? (
                    <Button asChild size="sm" variant="secondary">
                      <a href={signFileUrl("transcript", s.id, admin.id, 10 * 60)} target="_blank" rel="noopener"><ExternalLink aria-hidden />{t("transcripts.openFile")}</a>
                    </Button>
                  ) : null}
                </div>
                <div className="text-sm">
                  <p className="mb-1 text-xs font-medium text-muted">{t("transcripts.reported")} ({mine.length})</p>
                  <ul className="flex flex-wrap gap-1.5">
                    {mine.map((r) => (
                      <li key={r.code}><Badge tone={r.source === "verified" ? "success" : "outline"}><span dir="ltr">{r.code}</span> {pickName(r, locale)}</Badge></li>
                    ))}
                  </ul>
                  {mine.length ? <p className="mt-1 text-xs text-muted">{ts("source.self_reported")}</p> : null}
                </div>
                <div className="flex gap-2">
                  <DecisionButton kind="transcript" id={s.id} decision="approved" label={t("decision.verify")} variant="primary" />
                  <DecisionButton kind="transcript" id={s.id} decision="rejected" label={t("decision.reject")} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
