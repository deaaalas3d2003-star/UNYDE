import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { DecisionButton } from "@/components/admin/decision";

export async function generateMetadata() {
  const t = await getTranslations("admin.copyright");
  return { title: t("title") };
}

export default async function CopyrightAdmin() {
  await requireUser({ roles: ["admin"] });
  const t = await getTranslations("admin");
  const tc = await getTranslations("common");
  const format = await getFormatter();
  const rows = await db
    .select({ r: schema.copyrightRequests, m: { id: schema.materials.id, title: schema.materials.title, courseId: schema.materials.courseId } })
    .from(schema.copyrightRequests)
    .leftJoin(schema.materials, eq(schema.materials.id, schema.copyrightRequests.materialId))
    .orderBy(desc(schema.copyrightRequests.createdAt))
    .limit(100);
  return (
    <div className="space-y-6">
      <PageHeader title={t("copyright.title")} description={t("copyright.subtitle")} />
      {rows.length === 0 ? <EmptyState title={t("copyright.empty")} /> : (
        <ul className="space-y-3">
          {rows.map(({ r, m }) => (
            <li key={r.id} className="space-y-2 rounded-lg border border-border bg-surface p-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={r.status === "open" ? "warning" : "neutral"}>{tc(`status.${r.status}`)}</Badge>
                <span className="text-xs text-muted">{format.dateTime(r.createdAt, { dateStyle: "medium" })}</span>
              </div>
              <p><span className="text-muted">{t("copyright.claimant")}: </span>{r.claimantName} (<span dir="ltr">{r.claimantEmail}</span>)</p>
              <p><span className="text-muted">{t("copyright.work")}: </span><span dir="auto">{r.workDescription}</span></p>
              {m?.id ? <p><span className="text-muted">{t("copyright.material")}: </span><Link className="text-primary hover:underline" href={`/courses/${m.courseId}/materials/${m.id}`} dir="auto">{m.title}</Link></p> : null}
              <p className="whitespace-pre-wrap rounded-md bg-surface-2 p-2" dir="auto">{r.details}</p>
              {r.resolutionNote ? <p className="text-xs text-muted">{r.resolutionNote}</p> : null}
              {r.status === "open" ? (
                <div className="flex flex-wrap gap-2">
                  <DecisionButton kind="copyright" id={r.id} decision="resolved" label={t("decision.resolve")} variant="primary" extraLabel={m?.id ? t("copyright.removeMaterial") : undefined} />
                  <DecisionButton kind="copyright" id={r.id} decision="dismissed" label={t("decision.dismiss")} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
