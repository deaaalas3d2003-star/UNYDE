import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/session";
import { getCourseForUser } from "@/lib/courses/queries";
import { CourseTabs } from "@/components/course/course-tabs";
import { Badge } from "@/components/ui/badge";
import { pickName } from "@/lib/utils";

export default async function CourseLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const user = await requireUser();
  const course = await getCourseForUser(user, courseId);
  if (!course) notFound();
  const locale = await getLocale();
  const t = await getTranslations("student");
  const tc = await getTranslations("common");
  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="outline" dir="ltr" className="font-mono">{course.code}</Badge>
          <Badge>{t("credits", { count: course.creditHours })}</Badge>
          <Badge tone="primary">{t(`category.${course.category}`)}</Badge>
          {course.isDemo ? <Badge tone="warning">{tc("demo.badge")}</Badge> : null}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{pickName(course, locale)}</h1>
        {locale === "ar" ? (
          <p className="text-sm text-muted" dir="ltr" lang="en">{course.nameEn}</p>
        ) : (
          <p className="text-sm text-muted" dir="rtl" lang="ar">{course.nameAr}</p>
        )}
      </header>
      <CourseTabs courseId={course.id} showPractice={user.role === "student"} />
      <div>{children}</div>
    </div>
  );
}
