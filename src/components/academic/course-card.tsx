import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { CourseState } from "@/lib/academic/engine";
import { CourseStateBadge, stateStyles } from "./course-state";

export function CourseCard({
  course,
  state,
  href,
  footer,
}: {
  course: { id: string; code: string; nameAr: string; nameEn: string; creditHours: number };
  state?: CourseState;
  href?: string;
  footer?: React.ReactNode;
}) {
  const locale = useLocale();
  const t = useTranslations("student");
  const primary = locale === "ar" ? course.nameAr : course.nameEn;
  const secondary = locale === "ar" ? course.nameEn : course.nameAr;
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-muted" dir="ltr">{course.code}</span>
        {state ? <CourseStateBadge state={state} /> : null}
      </div>
      <p className="mt-2 font-semibold leading-snug">{primary}</p>
      <p className="mt-0.5 text-xs text-muted" lang={locale === "ar" ? "en" : "ar"}>{secondary}</p>
      <p className="mt-3 text-xs text-muted">{t("credits", { count: course.creditHours })}</p>
      {footer}
    </>
  );
  const cls = cn(
    "block rounded-lg border p-4 shadow-card transition-shadow",
    state ? stateStyles[state].ring : "border-border bg-surface",
    href && "hover:shadow-raised focus-visible:shadow-raised",
  );
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}
