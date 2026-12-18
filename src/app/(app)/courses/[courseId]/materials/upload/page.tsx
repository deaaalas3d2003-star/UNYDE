import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getCourseForUser } from "@/lib/courses/queries";
import { env } from "@/lib/env";
import { UploadForm } from "@/components/course/upload-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export async function generateMetadata() {
  const t = await getTranslations("course.upload");
  return { title: t("title") };
}

export default async function UploadPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const user = await requireUser();
  const course = await getCourseForUser(user, courseId);
  if (!course) notFound();
  const t = await getTranslations("course");
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href={`/courses/${course.id}/materials`} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="rtl-flip size-4" aria-hidden />
        {t("viewer.back")}
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>{t("upload.title")}</CardTitle>
          <CardDescription>{user.role === "student" ? t("upload.studentDesc") : t("upload.professorDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <UploadForm courseId={course.id} role={user.role} maxMb={env.MAX_UPLOAD_MB} />
        </CardContent>
      </Card>
    </div>
  );
}
