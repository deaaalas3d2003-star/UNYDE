import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq, ne } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { loadPrereqGroups } from "@/lib/academic/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { AddPrereqForm, CourseEditForm } from "@/components/admin/academic-forms";
import { RemoveGroupButton } from "@/components/admin/decision";
import { pickName } from "@/lib/utils";

export default async function AdminCourse({ params }: { params: Promise<{ courseId: string }> }) {
  await requireUser({ roles: ["admin"] });
  const { courseId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) notFound();
  const course = await db.query.courses.findFirst({ where: eq(schema.courses.id, courseId) });
  if (!course) notFound();
  const t = await getTranslations("admin.academic");
  const locale = await getLocale();
  const others = await db.select().from(schema.courses).where(ne(schema.courses.id, course.id)).orderBy(asc(schema.courses.code));
  const byId = new Map(others.map((c) => [c.id, c]));
  const groups = await loadPrereqGroups([course.id]);

  return (
    <div className="space-y-6">
      <Link href="/admin/academic" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="rtl-flip size-4" aria-hidden />{t("title")}
      </Link>
      <PageHeader title={`${course.code} · ${pickName(course, locale)}`} />
      <Card>
        <CardHeader><CardTitle>{t("edit")}</CardTitle></CardHeader>
        <CardContent><CourseEditForm course={course} /></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>{t("prereqs")}</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          {groups.length ? (
            <ul className="space-y-2">
              {groups.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-sm">
                  <span>
                    <span className="font-medium">{g.kind === "prerequisite" ? t("prerequisite") : t("corequisite")}</span>
                    {" — "}
                    {g.minRequired < g.courseIds.length ? t("anyOf", { min: g.minRequired }) : t("allOf")}{" "}
                    {g.courseIds.map((id) => byId.get(id)?.code ?? "?").join(locale === "ar" ? "، " : ", ")}
                  </span>
                  <RemoveGroupButton groupId={g.id} label={t("remove")} />
                </li>
              ))}
            </ul>
          ) : null}
          <div className="border-t border-border pt-4">
            <AddPrereqForm courseId={course.id} options={others.map((c) => ({ id: c.id, label: `${c.code} — ${pickName(c, locale)}` }))} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
