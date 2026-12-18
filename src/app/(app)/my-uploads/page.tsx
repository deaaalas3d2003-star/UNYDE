import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Lock, Upload } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { DeleteOwnMaterial } from "@/components/course/delete-own-material";
import { pickName } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("student.uploads");
  return { title: t("title") };
}

export default async function MyUploads() {
  const user = await requireUser();
  const t = await getTranslations("student.uploads");
  const tm = await getTranslations("course.materials");
  const tc = await getTranslations("common");
  const format = await getFormatter();
  const locale = await getLocale();
  const rows = await db
    .select({ m: schema.materials, course: { id: schema.courses.id, code: schema.courses.code, nameAr: schema.courses.nameAr, nameEn: schema.courses.nameEn } })
    .from(schema.materials)
    .innerJoin(schema.courses, eq(schema.courses.id, schema.materials.courseId))
    .where(eq(schema.materials.uploaderId, user.id))
    .orderBy(desc(schema.materials.createdAt));

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("subtitle")} />
      {rows.length === 0 ? (
        <EmptyState icon={<Upload />} title={t("empty")} />
      ) : (
        <ul className="space-y-2.5">
          {rows.map(({ m, course }) => (
            <li key={m.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-surface p-4">
              <div className="min-w-0 space-y-1.5">
                {m.status === "removed" ? (
                  <p className="font-medium" dir="auto">{m.title}</p>
                ) : (
                  <Link href={`/courses/${course.id}/materials/${m.id}`} className="font-medium hover:underline" dir="auto">{m.title}</Link>
                )}
                <p className="text-xs text-muted">
                  <span dir="ltr" className="font-mono">{course.code}</span> · {pickName(course, locale)} · {tm(`kind.${m.kind}`)} · {format.dateTime(m.createdAt, { dateStyle: "medium" })}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {m.visibility === "private" ? (
                    <Badge><Lock aria-hidden />{t("private")}</Badge>
                  ) : (
                    <Badge tone={m.status === "approved" ? "success" : m.status === "pending" ? "warning" : "danger"}>{tc(`status.${m.status}`)}</Badge>
                  )}
                  {m.extractionStatus === "failed" ? <Badge tone="danger">{tm("extractionFailed")}</Badge> : null}
                </div>
                {m.reviewNote && (m.status === "rejected" || m.status === "removed") ? (
                  <p className="text-sm text-muted">{t("reviewNote", { note: m.reviewNote })}</p>
                ) : null}
              </div>
              {!(m.visibility === "shared" && m.status === "approved") ? <DeleteOwnMaterial materialId={m.id} redirectTo="/my-uploads" /> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
