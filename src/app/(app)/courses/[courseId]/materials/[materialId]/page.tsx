import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, Download, ExternalLink } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { getMaterialForUser, getMaterialPages } from "@/lib/courses/queries";
import { signFileUrl } from "@/lib/storage";
import { formatBytes } from "@/lib/utils";
import { ExtractedText } from "@/components/course/extracted-text";
import { DeleteOwnMaterial } from "@/components/course/delete-own-material";
import { ReportButton } from "@/components/report-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/misc";

type Params = { courseId: string; materialId: string };

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { materialId } = await params;
  const user = await requireUser();
  const m = await getMaterialForUser(user, materialId);
  return m ? { title: m.title } : {};
}

export default async function MaterialViewer({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<{ loc?: string }>;
}) {
  const { courseId, materialId } = await params;
  const { loc } = await searchParams;
  const user = await requireUser();
  const m = await getMaterialForUser(user, materialId);
  if (!m || m.courseId !== courseId) notFound();
  const t = await getTranslations("course");
  const tc = await getTranslations("common");
  const tu = await getTranslations("student.uploads");
  const format = await getFormatter();
  const locale = await getLocale();

  const pages = await getMaterialPages(m.id);
  const unit = (m.locationUnit ?? "page") as "page" | "slide" | "section";
  const focus = loc && /^\d{1,4}$/.test(loc) ? Number(loc) : null;
  const fileUrl = signFileUrl("material", m.id, user.id, 30 * 60);
  const mine = m.uploaderId === user.id;
  const uploader = m.uploaderId
    ? await db.query.user.findFirst({ where: eq(schema.user.id, m.uploaderId), columns: { role: true } })
    : null;
  const who = uploader?.role === "professor" ? t("viewer.uploaderProfessor") : uploader?.role === "admin" ? t("viewer.uploaderAdmin") : t("viewer.uploaderStudent");
  const isPdf = m.fileType === "pdf";
  const canDelete = mine && !(m.visibility === "shared" && m.status === "approved");

  return (
    <div className="space-y-5">
      <Link href={`/courses/${courseId}/materials`} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="rtl-flip size-4" aria-hidden />
        {t("viewer.back")}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <h2 className="text-xl font-semibold" dir="auto">{m.title}</h2>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="primary">{t(`materials.kind.${m.kind}`)}</Badge>
            {m.isDemo ? <Badge tone="warning">{tc("demo.badge")}</Badge> : null}
            {m.visibility === "private" ? <Badge>{t("materials.visibility.private")}</Badge> : null}
            {m.status !== "approved" ? <Badge tone={m.status === "pending" ? "warning" : "danger"}>{tc(`status.${m.status}`)}</Badge> : null}
          </div>
          {m.description ? <p className="max-w-2xl text-sm text-muted" dir="auto">{m.description}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {isPdf ? (
            <Button asChild variant="secondary" size="sm">
              <a href={fileUrl} target="_blank" rel="noopener">
                <ExternalLink aria-hidden />
                {t("viewer.openOriginal")}
              </a>
            </Button>
          ) : null}
          <Button asChild variant="secondary" size="sm">
            <a href={`${fileUrl}&download=1`} download>
              <Download aria-hidden />
              {tc("actions.download")}
            </a>
          </Button>
          {!mine ? <ReportButton targetType="material" targetId={m.id} label={t("viewer.report")} /> : null}
          {canDelete ? <DeleteOwnMaterial materialId={m.id} redirectTo={`/courses/${courseId}/materials`} /> : null}
        </div>
      </div>

      {m.isDemo ? <Alert tone="warning">{tc("demo.materialNotice")}</Alert> : null}
      {mine && m.status === "pending" ? <Alert tone="info">{tu("pendingHint")}</Alert> : null}
      {mine && m.reviewNote && m.status === "rejected" ? <Alert tone="danger">{tu("reviewNote", { note: m.reviewNote })}</Alert> : null}
      {m.extractionStatus === "failed" ? <Alert tone="warning" title={t("materials.extractionFailed")}>{t("materials.extractionFailedHint")}</Alert> : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <div className="space-y-6 min-w-0">
          {isPdf ? (
            <section aria-labelledby="preview-h" className="space-y-2">
              <h3 id="preview-h" className="text-sm font-semibold">{t("viewer.preview")}</h3>
              <iframe
                src={`${fileUrl}#page=${focus ?? 1}`}
                title={m.title}
                className="h-[70vh] w-full rounded-lg border border-border bg-surface-2"
              />
            </section>
          ) : (
            <Alert tone="info">{t("viewer.noPreview")}</Alert>
          )}
          {pages.length > 0 ? (
            <section aria-labelledby="text-h" className="space-y-2">
              <div>
                <h3 id="text-h" className="text-sm font-semibold">{t("viewer.extracted")}</h3>
                <p className="text-xs text-muted">{t("viewer.extractedHint", { unit: t(`viewer.unit.${unit}`) })}</p>
              </div>
              <ExtractedText pages={pages} unit={unit} focus={focus} />
            </section>
          ) : null}
        </div>

        <aside>
          <Card>
            <CardHeader><CardTitle className="text-base">{t("viewer.details")}</CardTitle></CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <div><dt className="text-muted">{t("viewer.file")}</dt><dd className="break-all" dir="auto">{m.originalFilename}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted">{t("viewer.type")}</dt><dd className="uppercase" dir="ltr">{m.fileType}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted">{t("viewer.size")}</dt><dd><span dir="ltr">{formatBytes(m.sizeBytes, locale)}</span></dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted">{t("viewer.uploaded")}</dt><dd>{format.dateTime(m.createdAt, { dateStyle: "medium" })}</dd></div>
                {m.semesterLabel ? <div className="flex justify-between gap-2"><dt className="text-muted">{t("upload.semester")}</dt><dd>{m.semesterLabel}</dd></div> : null}
                {m.academicYear ? <div className="flex justify-between gap-2"><dt className="text-muted">{t("upload.academicYear")}</dt><dd dir="ltr">{m.academicYear}</dd></div> : null}
                {m.examType ? <div className="flex justify-between gap-2"><dt className="text-muted">{t("upload.examType")}</dt><dd>{m.examType}</dd></div> : null}
              </dl>
              {m.status === "approved" && m.visibility === "shared" ? (
                <p className="mt-4 border-t border-border pt-3 text-xs text-muted">{t("viewer.sourceNote", { who })}</p>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
