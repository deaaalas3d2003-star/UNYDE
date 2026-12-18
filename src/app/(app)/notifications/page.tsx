import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { Bell } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { MarkAllRead } from "@/components/notifications/mark-read";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("common.nav");
  return { title: t("notifications") };
}

/** Only allow internal links stored with notifications. */
const safeLink = (link: string | null) => (link && link.startsWith("/") && !link.startsWith("//") ? link : null);

export default async function NotificationsPage() {
  const user = await requireUser({ allowIncompleteOnboarding: true });
  const t = await getTranslations("common");
  const format = await getFormatter();
  const rows = await db
    .select()
    .from(schema.notifications)
    .where(eq(schema.notifications.userId, user.id))
    .orderBy(desc(schema.notifications.createdAt))
    .limit(100);
  const unread = rows.some((r) => !r.readAt);
  const known = new Set(["claim_approved", "claim_rejected", "professor_verified", "professor_rejected", "material_approved", "material_rejected", "material_removed", "transcript_verified", "transcript_rejected", "report_resolved", "new_material"]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("nav.notifications")} actions={unread ? <MarkAllRead /> : undefined} />
      {rows.length === 0 ? (
        <EmptyState icon={<Bell />} title={t("notifications.empty")} />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {rows.filter((n) => known.has(n.type)).map((n) => {
            const params = { note: "", course: "", title: "", ...n.params };
            const title = t(`notifications.${n.type}.title` as "notifications.claim_approved.title", params);
            const body = t(`notifications.${n.type}.body` as "notifications.claim_approved.body", params);
            const href = safeLink(n.link);
            const content = (
              <div className={cn("flex gap-3 p-4", !n.readAt && "bg-primary-soft/30")}>
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-primary")} aria-hidden />
                <div className="min-w-0 space-y-0.5">
                  <p className="font-medium">{title}</p>
                  <p className="text-sm text-muted" dir="auto">{body}</p>
                  <p className="text-xs text-muted">{format.relativeTime(n.createdAt)}</p>
                </div>
              </div>
            );
            return <li key={n.id}>{href ? <Link href={href} className="block hover:bg-surface-2">{content}</Link> : content}</li>;
          })}
        </ul>
      )}
    </div>
  );
}
