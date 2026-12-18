import Link from "next/link";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { signFileUrl } from "@/lib/storage";
import { formatBytes } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { DecisionButton } from "@/components/admin/decision";
import { cn } from "@/lib/utils";

const STATUSES = ["pending", "approved", "rejected", "removed"] as const;

export async function generateMetadata() {
  const t = await getTranslations("admin.moderation");
  return { title: t("title") };
}

export default async function ModerationPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const admin = await requireUser({ roles: ["admin"] });
  const { status: raw } = await searchParams;
  const status = (STATUSES as readonly string[]).includes(raw ?? "") ? (raw as (typeof STATUSES)[number]) : "pending";
  const t = await getTranslations("admin");
  const tm = await getTranslations("course.materials");
  const tc = await getTranslations("common");
  const format = await getFormatter();

  // Private notes are the owner's own space: they are never part of moderation.
  const rows = await db
    .select({
      m: schema.materials,
      course: { code: schema.courses.code, id: schema.courses.id },
      uploader: { name: schema.user.name, role: schema.user.role, email: schema.user.email },
    })
    .from(schema.materials)
    .innerJoin(schema.courses, eq(schema.courses.id, schema.materials.courseId))
    .leftJoin(schema.user, eq(schema.user.id, schema.materials.uploaderId))
    .where(eq(schema.materials.status, status))
    .orderBy(status === "pending" ? asc(schema.materials.createdAt) : desc(schema.materials.updatedAt))
    .limit(50);
  const shared = rows.filter((r) => r.m.visibility === "shared");
  const ids = shared.map((r) => r.m.id);
  const pages = ids.length
    ? await db
        .select({ materialId: schema.materialPages.materialId, pageNumber: schema.materialPages.pageNumber, text: schema.materialPages.text })
        .from(schema.materialPages)
        .where(inArray(schema.materialPages.materialId, ids))
        .orderBy(asc(schema.materialPages.pageNumber))
    : [];
  const preview = new Map<string, string>();
  for (const p of pages) if (!preview.has(p.materialId)) preview.set(p.materialId, p.text.slice(0, 600));

  return (
    <div className="space-y-6">
      <PageHeader title={t("moderation.title")} description={t("moderation.subtitle")} />
      <nav className="flex flex-wrap gap-2" aria-label={t("moderation.title")}>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/moderation?status=${s}`}
            aria-current={s === status ? "page" : undefined}
            className={cn("rounded-full border px-3 py-1 text-sm", s === status ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-muted hover:text-foreground")}
          >
            {t(`moderation.tabs.${s}`)}
          </Link>
        ))}
      </nav>
      {shared.length === 0 ? <EmptyState title={t("moderation.empty")} /> : (
        <ul className="space-y-4">
          {shared.map(({ m, course, uploader }) => (
            <li key={m.id} className="space-y-3 rounded-xl border border-border bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="font-semibold" dir="auto">{m.title}</p>
                  <p className="text-xs text-muted">
                    <span dir="ltr" className="font-mono">{course.code}</span> · {tm(`kind.${m.kind}`)} · <span className="uppercase" dir="ltr">{m.fileType}</span> · <span dir="ltr">{formatBytes(m.sizeBytes, "en")}</span> · {format.dateTime(m.createdAt, { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                  <p className="text-xs text-muted">
                    {t("moderation.uploader")}: {uploader ? <>{uploader.name} (<span dir="ltr">{uploader.email}</span>) · {tc(`roles.${uploader.role}`)}</> : "—"}
                  </p>
                  {m.description ? <p className="text-sm text-muted" dir="auto">{m.description}</p> : null}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Badge tone={m.scanStatus === "clean" ? "success" : m.scanStatus === "not_scanned" ? "neutral" : "danger"}>{t(`moderation.scan.${m.scanStatus}`)}</Badge>
                    <Badge tone={m.extractionStatus === "ready" ? "success" : "danger"}>{t(`moderation.extraction.${m.extractionStatus}`)}</Badge>
                    <Badge tone={m.rightsDeclaration ? "success" : "warning"}>{m.rightsDeclaration ? t("moderation.rights") : t("moderation.rightsMissing")}</Badge>
                    {m.indexedAt ? <Badge tone="primary">{t("moderation.indexed")}</Badge> : null}
                    {m.isDemo ? <Badge tone="warning">{tc("demo.badge")}</Badge> : null}
                  </div>
                </div>
                <Button asChild size="sm" variant="secondary">
                  <a href={signFileUrl("material", m.id, admin.id, 15 * 60)} target="_blank" rel="noopener"><ExternalLink aria-hidden />{t("moderation.openFile")}</a>
                </Button>
              </div>
              <details className="rounded-md border border-border bg-background p-3 text-sm">
                <summary className="cursor-pointer font-medium">{t("moderation.preview")}</summary>
                <p className="mt-2 whitespace-pre-wrap leading-6 text-muted" dir="auto">{preview.get(m.id) ?? t("moderation.noText")}</p>
                <Link href={`/courses/${course.id}/materials/${m.id}`} className="mt-2 inline-block text-primary hover:underline">{tc("actions.open")}</Link>
              </details>
              {m.reviewNote ? <p className="text-xs text-muted">{m.reviewNote}</p> : null}
              <div className="flex flex-wrap gap-2">
                {status !== "approved" && m.scanStatus !== "infected" ? <DecisionButton kind="material" id={m.id} decision="approved" label={t("decision.approve")} variant="primary" /> : null}
                {status === "pending" ? <DecisionButton kind="material" id={m.id} decision="rejected" label={t("decision.reject")} /> : null}
                {status !== "removed" ? <DecisionButton kind="material" id={m.id} decision="removed" label={t("decision.remove")} variant="danger" /> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
