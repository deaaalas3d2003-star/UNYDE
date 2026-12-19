import Link from "next/link";
import { sql } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { db } from "@/db";
import { requireUser } from "@/lib/session";
import { env, features } from "@/lib/env";
import { Alert, PageHeader, StatCard } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("admin.overview");
  return { title: t("title") };
}

export default async function AdminHome() {
  const me = await requireUser({ roles: ["admin"] });
  const t = await getTranslations("admin.overview");
  const nf = new Intl.NumberFormat(await getLocale());
  const [c] = (await db.execute(sql`
    SELECT
      (SELECT count(*)::int FROM materials WHERE status = 'pending') AS materials,
      (SELECT count(*)::int FROM professor_profiles WHERE verification_status = 'pending') AS professors,
      (SELECT count(*)::int FROM course_claims WHERE status = 'pending') AS claims,
      (SELECT count(*)::int FROM transcript_submissions WHERE status = 'pending') AS transcripts,
      (SELECT count(*)::int FROM content_reports WHERE status = 'open') AS reports,
      (SELECT count(*)::int FROM copyright_requests WHERE status = 'open') AS copyright,
      (SELECT count(*)::int FROM "user" WHERE deletion_requested_at IS NOT NULL) AS deletions,
      (SELECT count(*)::int FROM "user") AS users,
      (SELECT count(*)::int FROM "user" WHERE role = 'student') AS students,
      (SELECT count(*)::int FROM "user" WHERE role = 'professor') AS profs,
      (SELECT count(*)::int FROM materials WHERE status = 'approved' AND visibility = 'shared') AS approved,
      (SELECT count(*)::int FROM ai_usage WHERE created_at >= date_trunc('day', now())) AS ai_today
  `)) as unknown as Record<string, number>[];

  const queues = [
    { href: "/admin/moderation", label: t("pendingMaterials"), n: c.materials },
    { href: "/admin/professors", label: t("pendingProfessors"), n: c.professors },
    { href: "/admin/claims", label: t("pendingClaims"), n: c.claims },
    { href: "/admin/transcripts", label: t("pendingTranscripts"), n: c.transcripts },
    { href: "/admin/reports", label: t("openReports"), n: c.reports },
    { href: "/admin/copyright", label: t("openCopyright"), n: c.copyright },
    { href: "/admin/users?deletion=1", label: t("deletionRequests"), n: c.deletions },
  ];
  const services = [
    { ok: features.liveAI, on: `${t("liveAI")} · ${env.AI_MODEL}`, off: t("demoAI") },
    { ok: features.smtp, on: t("smtpOn"), off: t("smtpOff") },
    { ok: features.push, on: t("pushOn"), off: t("pushOff") },
    { ok: features.malwareScan, on: t("scanOn"), off: t("scanOff") },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title={t("title")} description={t("subtitle")} />
      {!me.twoFactorEnabled ? (
        <Alert tone="warning" title={t("twoFactorBanner.title")}>
          <p>{t("twoFactorBanner.body")}</p>
          <Link href="/settings" className="mt-1 inline-block font-medium text-primary hover:underline">{t("twoFactorBanner.action")}</Link>
        </Alert>
      ) : null}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-muted">{t("queues")}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {queues.map((q) => (
            <li key={q.href}>
              <Link href={q.href} className={cn("block rounded-lg border bg-surface p-4 transition hover:shadow-card", q.n > 0 ? "border-warning/40" : "border-border")}>
                <p className="text-xs font-medium text-muted">{q.label}</p>
                <p className={cn("mt-1 text-2xl font-semibold", q.n > 0 && "text-warning")}>{nf.format(q.n)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-muted">{t("platform")}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label={t("users")} value={nf.format(c.users)} />
          <StatCard label={t("students")} value={nf.format(c.students)} />
          <StatCard label={t("professors")} value={nf.format(c.profs)} />
          <StatCard label={t("materials")} value={nf.format(c.approved)} />
          <StatCard label={t("aiToday")} value={nf.format(c.ai_today)} />
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-muted">{t("mode")}</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {services.map((s) => (
            <li key={s.on} className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm">
              {s.ok ? <CheckCircle2 className="size-4 text-success" aria-hidden /> : <CircleAlert className="size-4 text-warning" aria-hidden />}
              {s.ok ? s.on : s.off}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
