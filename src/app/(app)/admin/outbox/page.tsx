import { desc } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { Alert, EmptyState, PageHeader } from "@/components/ui/misc";
import { features } from "@/lib/env";

export async function generateMetadata() {
  const t = await getTranslations("admin.outbox");
  return { title: t("title") };
}

/**
 * Email bodies are deliberately NOT shown: they can contain password-reset and
 * verification links, and showing them would let an administrator take over
 * any account.
 */
export default async function OutboxAdmin() {
  await requireUser({ roles: ["admin"] });
  const t = await getTranslations("admin.outbox");
  const to = await getTranslations("admin.overview");
  const format = await getFormatter();
  const rows = await db
    .select({ id: schema.emailOutbox.id, to: schema.emailOutbox.to, subject: schema.emailOutbox.subject, status: schema.emailOutbox.status, createdAt: schema.emailOutbox.createdAt })
    .from(schema.emailOutbox)
    .orderBy(desc(schema.emailOutbox.createdAt))
    .limit(200);
  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("subtitle")} />
      {!features.smtp ? <Alert tone="warning">{to("smtpOff")}</Alert> : null}
      {rows.length === 0 ? <EmptyState title={t("empty")} /> : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium" dir="auto">{r.subject}</p>
                <p className="text-muted" dir="ltr">{r.to}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={r.status === "sent" ? "success" : r.status === "failed" ? "danger" : "warning"}>{t(`statusValue.${r.status}`)}</Badge>
                <span className="text-xs text-muted">{format.dateTime(r.createdAt, { dateStyle: "short", timeStyle: "short" })}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
