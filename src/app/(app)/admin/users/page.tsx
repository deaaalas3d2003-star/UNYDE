import { and, desc, ilike, isNotNull, or, type SQL } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { UserControls } from "@/components/admin/decision";

export async function generateMetadata() {
  const t = await getTranslations("admin.users");
  return { title: t("title") };
}

export default async function UsersAdmin({ searchParams }: { searchParams: Promise<{ q?: string; deletion?: string }> }) {
  const admin = await requireUser({ roles: ["admin"] });
  const { q = "", deletion } = await searchParams;
  const t = await getTranslations("admin.users");
  const tc = await getTranslations("common");
  const format = await getFormatter();
  const query = q.trim().slice(0, 100).replace(/[\\%_]/g, (m) => `\\${m}`);
  const conds: SQL[] = [];
  if (query) conds.push(or(ilike(schema.user.name, `%${query}%`), ilike(schema.user.email, `%${query}%`), ilike(schema.user.username, `%${query}%`))!);
  if (deletion) conds.push(isNotNull(schema.user.deletionRequestedAt));
  const rows = await db.select().from(schema.user).where(conds.length ? and(...conds) : undefined).orderBy(desc(schema.user.createdAt)).limit(100);

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("subtitle")} />
      <form className="flex gap-2" role="search">
        <Input name="q" defaultValue={q} placeholder={t("search")} aria-label={t("search")} dir="auto" />
        <Button type="submit" variant="secondary">{tc("actions.search")}</Button>
      </form>
      {rows.length === 0 ? <EmptyState title={t("empty")} /> : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {rows.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0 space-y-0.5 text-sm">
                <p className="font-medium">{u.name} {u.id === admin.id ? <Badge tone="primary">{t("you")}</Badge> : null}</p>
                <p className="text-muted" dir="ltr">{u.username ? `${u.username} · ` : ""}{u.email}</p>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <Badge tone="outline">{tc(`roles.${u.role}`)}</Badge>
                  {u.status === "suspended" ? <Badge tone="danger">{tc("status.suspended")}</Badge> : null}
                  {u.isDemoAccount ? <Badge tone="warning">{tc("demo.account")}</Badge> : null}
                  {u.deletionRequestedAt ? <Badge tone="danger">{t("deletionRequested")} · {format.dateTime(u.deletionRequestedAt, { dateStyle: "medium" })}</Badge> : null}
                  <span className="text-xs text-muted">{t("joined")}: {format.dateTime(u.createdAt, { dateStyle: "medium" })}</span>
                </div>
              </div>
              {u.id !== admin.id ? <UserControls userId={u.id} role={u.role} status={u.status} deletionRequested={Boolean(u.deletionRequestedAt)} /> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
