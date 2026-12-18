import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { DecisionButton } from "@/components/admin/decision";

export async function generateMetadata() {
  const t = await getTranslations("admin.reports");
  return { title: t("title") };
}

export default async function ReportsAdmin() {
  await requireUser({ roles: ["admin"] });
  const t = await getTranslations("admin");
  const tr = await getTranslations("course.report");
  const tc = await getTranslations("common");
  const format = await getFormatter();
  const rows = await db
    .select({ r: schema.contentReports, reporter: { name: schema.user.name, email: schema.user.email } })
    .from(schema.contentReports)
    .leftJoin(schema.user, eq(schema.user.id, schema.contentReports.reporterId))
    .orderBy(desc(schema.contentReports.createdAt))
    .limit(100);
  const open = rows.filter((x) => x.r.status === "open");
  const closed = rows.filter((x) => x.r.status !== "open").slice(0, 20);

  // Resolve material targets to a title + link; chat messages are shown in full to admins only.
  const matIds = rows.filter((x) => x.r.targetType === "material").map((x) => x.r.targetId).filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  const mats = matIds.length ? await db.select({ id: schema.materials.id, title: schema.materials.title, courseId: schema.materials.courseId }).from(schema.materials).where(inArray(schema.materials.id, matIds)) : [];
  const msgIds = rows.filter((x) => x.r.targetType === "chat_message").map((x) => x.r.targetId).filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  const msgs = msgIds.length ? await db.select({ id: schema.chatMessages.id, content: schema.chatMessages.content }).from(schema.chatMessages).where(inArray(schema.chatMessages.id, msgIds)) : [];
  const qIds = rows.filter((x) => x.r.targetType === "question").map((x) => x.r.targetId).filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  const qs = qIds.length ? await db.select({ id: schema.practiceQuestions.id, prompt: schema.practiceQuestions.prompt }).from(schema.practiceQuestions).where(inArray(schema.practiceQuestions.id, qIds)) : [];

  const target = (r: (typeof rows)[number]["r"]) => {
    const m = mats.find((x) => x.id === r.targetId);
    if (m) return <Link className="text-primary hover:underline" href={`/courses/${m.courseId}/materials/${m.id}`} dir="auto">{m.title}</Link>;
    const msg = msgs.find((x) => x.id === r.targetId);
    if (msg) return <span className="line-clamp-3 whitespace-pre-wrap" dir="auto">{msg.content || "—"}</span>;
    const q = qs.find((x) => x.id === r.targetId);
    if (q) return <span dir="auto">{q.prompt}</span>;
    return <span className="font-mono text-xs" dir="ltr">{r.targetType}:{r.targetId}</span>;
  };

  const item = ({ r, reporter }: (typeof rows)[number], actions: boolean) => (
    <li key={r.id} className="space-y-2 rounded-lg border border-border bg-surface p-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="danger">{tr(`reasons.${r.reason}`)}</Badge>
        <Badge tone="outline">{r.targetType}</Badge>
        {!actions ? <Badge>{tc(`status.${r.status}`)}</Badge> : null}
        <span className="text-xs text-muted">{format.dateTime(r.createdAt, { dateStyle: "medium", timeStyle: "short" })}</span>
      </div>
      <div><span className="text-muted">{t("reports.target")}: </span>{target(r)}</div>
      {r.details ? <p className="rounded-md bg-surface-2 p-2" dir="auto">{r.details}</p> : null}
      <p className="text-xs text-muted">{t("reports.reporter")}: {reporter?.name ?? "—"}</p>
      {r.resolutionNote ? <p className="text-xs text-muted">{r.resolutionNote}</p> : null}
      {actions ? (
        <div className="flex flex-wrap gap-2">
          <DecisionButton kind="report" id={r.id} decision="resolved" label={t("decision.resolve")} variant="primary" extraLabel={r.targetType === "material" || r.targetType === "question" ? t("decision.removeContent") : undefined} />
          <DecisionButton kind="report" id={r.id} decision="dismissed" label={t("decision.dismiss")} />
        </div>
      ) : null}
    </li>
  );

  return (
    <div className="space-y-6">
      <PageHeader title={t("reports.title")} description={t("reports.subtitle")} />
      {open.length === 0 ? <EmptyState title={t("reports.empty")} /> : <ul className="space-y-3">{open.map((x) => item(x, true))}</ul>}
      {closed.length ? (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-muted">{t("reports.history")}</h2>
          <ul className="space-y-2">{closed.map((x) => item(x, false))}</ul>
        </section>
      ) : null}
    </div>
  );
}
