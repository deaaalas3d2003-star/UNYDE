import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Upload } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getCourseForUser, listCourseMaterials } from "@/lib/courses/queries";
import { MaterialRow } from "@/components/course/material-row";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { schema } from "@/db";
import { cn } from "@/lib/utils";

type Kind = (typeof schema.materialKindEnum.enumValues)[number];

export async function generateMetadata() {
  const t = await getTranslations("course.materials");
  return { title: t("title") };
}

export default async function MaterialsPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ kind?: string }>;
}) {
  const { courseId } = await params;
  const { kind } = await searchParams;
  const user = await requireUser();
  const course = await getCourseForUser(user, courseId);
  if (!course) notFound();
  const t = await getTranslations("course.materials");

  const all = await listCourseMaterials(course.id, user.id);
  const kinds = [...new Set(all.map((m) => m.kind))] as Kind[];
  const activeKind = kinds.includes(kind as Kind) ? (kind as Kind) : null;
  const list = activeKind ? all.filter((m) => m.kind === activeKind) : all;

  const byChapter = new Map<number | null, typeof list>();
  for (const m of list) byChapter.set(m.chapter, [...(byChapter.get(m.chapter) ?? []), m]);
  const chapters = [...byChapter.keys()].sort((a, b) => (a ?? 999) - (b ?? 999));

  const chip = (href: string, label: string, active: boolean) => (
    <Link
      key={href}
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded-full border px-3 py-1 text-sm transition",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-muted hover:text-foreground",
      )}
    >
      {label}
    </Link>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {kinds.length > 1 ? (
          <nav aria-label={t("filterAll")} className="flex flex-wrap gap-2">
            {chip(`/courses/${course.id}/materials`, t("filterAll"), !activeKind)}
            {kinds.map((k) => chip(`/courses/${course.id}/materials?kind=${k}`, t(`kind.${k}`), activeKind === k))}
          </nav>
        ) : <span />}
        <Button asChild size="sm">
          <Link href={`/courses/${course.id}/materials/upload`}>
            <Upload aria-hidden />
            {t("upload")}
          </Link>
        </Button>
      </div>

      {list.length === 0 ? (
        <EmptyState title={t("empty")} description={t("emptyHint")} />
      ) : (
        <div className="space-y-6">
          {chapters.map((ch) => (
            <section key={String(ch)} aria-labelledby={`ch-${ch}`} className="space-y-2.5">
              <h2 id={`ch-${ch}`} className="text-sm font-semibold text-muted">
                {ch == null ? t("noChapter") : t("chapter", { n: ch })}
              </h2>
              <ul className="grid gap-2.5 md:grid-cols-2">
                {byChapter.get(ch)!.map((m) => (
                  <MaterialRow key={m.id} m={{ ...m, courseId: course.id, mine: m.uploaderId === user.id }} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
