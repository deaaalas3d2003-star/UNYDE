import { desc, eq } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { EmptyState, PageHeader } from "@/components/ui/misc";

export async function generateMetadata() {
  const t = await getTranslations("admin.audit");
  return { title: t("title") };
}

export default async function AuditAdmin() {
  await requireUser({ roles: ["admin"] });
  const t = await getTranslations("admin.audit");
  const format = await getFormatter();
  const rows = await db
    .select({ a: schema.auditLogs, actor: schema.user.name })
    .from(schema.auditLogs)
    .leftJoin(schema.user, eq(schema.user.id, schema.auditLogs.actorId))
    .orderBy(desc(schema.auditLogs.createdAt))
    .limit(200);
  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("subtitle")} />
      {rows.length === 0 ? <EmptyState title={t("empty")} /> : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-xs text-muted">
              <tr>
                <th className="px-3 py-2 text-start font-medium">{t("time")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("actor")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("action")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("target")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(({ a, actor }) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap px-3 py-2 text-muted">{format.dateTime(a.createdAt, { dateStyle: "short", timeStyle: "medium" })}</td>
                  <td className="px-3 py-2">{actor ?? t("system")}</td>
                  <td className="px-3 py-2 font-mono text-xs" dir="ltr">{a.action}</td>
                  <td className="px-3 py-2 font-mono text-xs text-muted" dir="ltr">{a.targetType ? `${a.targetType}:${a.targetId?.slice(0, 8)}` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
