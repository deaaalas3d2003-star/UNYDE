import { asc, eq } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { loadPrereqGroups } from "@/lib/academic/queries";
import { Logo } from "@/components/brand";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { StudentOnboarding, type OnboardingData } from "@/components/onboarding/student-onboarding";
import { completeProfessorOnboardingAction } from "@/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { redirect } from "next/navigation";
import { homePathFor } from "@/lib/session";

export default async function OnboardingPage() {
  const user = await requireUser({ allowIncompleteOnboarding: true });
  if (user.onboardingCompleted) redirect(homePathFor(user.role));
  const t = await getTranslations("onboarding");
  const locale = await getLocale();

  let content: React.ReactNode;
  if (user.role === "professor") {
    const profile = await db.query.professorProfiles.findFirst({ where: eq(schema.professorProfiles.userId, user.id) });
    const tc = await getTranslations("common.status");
    content = (
      <div className="space-y-5 rounded-xl border border-border bg-surface p-6 shadow-card">
        <h1 className="text-2xl font-semibold">{t("professor.title")}</h1>
        <p className="text-muted">{t("professor.body")}</p>
        <p className="flex items-center gap-2 text-sm">
          {t("professor.status")}: <Badge tone="warning">{tc(profile?.verificationStatus ?? "pending")}</Badge>
        </p>
        <form action={completeProfessorOnboardingAction}>
          <Button type="submit">{t("professor.continue")}</Button>
        </form>
      </div>
    );
  } else {
    const [universities, faculties, specializations, plans] = await Promise.all([
      db.select().from(schema.universities).orderBy(asc(schema.universities.nameEn)),
      db.select().from(schema.faculties).orderBy(asc(schema.faculties.nameEn)),
      db.select().from(schema.specializations).orderBy(asc(schema.specializations.nameEn)),
      db.select().from(schema.academicPlans).where(eq(schema.academicPlans.isActive, true)),
    ]);
    const planCourses = await db
      .select({
        planId: schema.planCourses.planId,
        id: schema.courses.id,
        code: schema.courses.code,
        nameAr: schema.courses.nameAr,
        nameEn: schema.courses.nameEn,
        category: schema.courses.category,
        creditHours: schema.courses.creditHours,
      })
      .from(schema.planCourses)
      .innerJoin(schema.courses, eq(schema.courses.id, schema.planCourses.courseId))
      .orderBy(asc(schema.planCourses.sortOrder));
    const groups = await loadPrereqGroups([...new Set(planCourses.map((c) => c.id))]);
    const data: OnboardingData = {
      universities: universities.map((u) => ({ id: u.id, nameAr: u.nameAr, nameEn: u.nameEn })),
      faculties: faculties.map((f) => ({ id: f.id, universityId: f.universityId, nameAr: f.nameAr, nameEn: f.nameEn })),
      specializations: specializations.map((s) => ({
        id: s.id,
        facultyId: s.facultyId,
        nameAr: s.nameAr,
        nameEn: s.nameEn,
        planId: plans.find((p) => p.specializationId === s.id)?.id ?? null,
        isDemo: s.isDemo,
      })),
      planCourses,
      prereqs: groups.filter((g) => g.kind === "prerequisite").map((g) => ({ courseId: g.courseId, min: g.minRequired, ids: g.courseIds })),
    };
    content = <StudentOnboarding data={data} initialLocale={locale as "ar" | "en"} />;
  }

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-3xl items-center justify-between p-4">
        <Logo />
        <LocaleSwitcher />
      </header>
      <main id="main" className="mx-auto max-w-3xl px-4 pb-16">{content}</main>
    </div>
  );
}
