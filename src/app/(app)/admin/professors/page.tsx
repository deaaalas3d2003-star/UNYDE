import { desc, eq } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { DecisionButton } from "@/components/admin/decision";

export async function generateMetadata() {
  const t = await getTranslations("admin.professors");
  return { title: t("title") };
}

export default async function ProfessorsAdmin() {
  await requireUser({ roles: ["admin"] });
  const t = await getTranslations("admin");
  const tc = await getTranslations("common");
  const format = await getFormatter();
  const rows = await db
    .select({ p: schema.professorProfiles, u: { id: schema.user.id, name: schema.user.name, email: schema.user.email, emailVerified: schema.user.emailVerified, createdAt: schema.user.createdAt } })
    .from(schema.professorProfiles)
    .innerJoin(schema.user, eq(schema.user.id, schema.professorProfiles.userId))
    .orderBy(desc(schema.professorProfiles.createdAt));
  const pending = rows.filter((r) => r.p.verificationStatus === "pending");
  const others = rows.filter((r) => r.p.verificationStatus !== "pending");

  const card = ({ p, u }: (typeof rows)[number], actions: boolean) => (
    <li key={u.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-surface p-4">
      <div className="space-y-1 text-sm">
        <p className="font-semibold">{u.name}</p>
        <p dir="ltr" className="text-start text-muted">{u.email} {u.emailVerified ? "✓" : ""}</p>
        <p className="text-muted">{p.title ?? "—"} · {t("professors.department")}: {p.department ?? "—"}</p>
        <p className="text-xs text-muted">{t("professors.registered")}: {format.dateTime(u.createdAt, { dateStyle: "medium" })}</p>
        {!actions ? <Badge tone={p.verificationStatus === "verified" ? "success" : "danger"}>{tc(`status.${p.verificationStatus === "verified" ? "verified" : "rejected"}`)}</Badge> : null}
      </div>
      <div className="flex gap-2">
        {p.verificationStatus !== "verified" ? <DecisionButton kind="professor" id={u.id} decision="verified" label={t("decision.verify")} variant="primary" /> : null}
        {p.verificationStatus !== "rejected" ? <DecisionButton kind="professor" id={u.id} decision="rejected" label={t("decision.reject")} variant={actions ? "secondary" : "danger"} /> : null}
      </div>
    </li>
  );

  return (
    <div className="space-y-6">
      <PageHeader title={t("professors.title")} description={t("professors.subtitle")} />
      {pending.length === 0 ? <EmptyState title={t("professors.empty")} /> : <ul className="space-y-3">{pending.map((r) => card(r, true))}</ul>}
      {others.length ? (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-muted">{t("professors.all")}</h2>
          <ul className="space-y-2">{others.map((r) => card(r, false))}</ul>
        </section>
      ) : null}
    </div>
  );
}
