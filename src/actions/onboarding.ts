"use server";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { assertUser } from "@/lib/session";
import { inconsistentCompletions } from "@/lib/academic/engine";
import { loadPrereqGroups } from "@/lib/academic/queries";
import { audit } from "@/lib/audit";
import type { ActionState } from "./types";

const input = z.object({
  universityId: z.uuid(),
  facultyId: z.uuid(),
  specializationId: z.uuid(),
  academicYear: z.coerce.number().int().min(1).max(7).optional(),
  completed: z.array(z.uuid()).max(200),
});

export async function completeStudentOnboardingAction(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await assertUser(["student"]);
  const parsed = input.safeParse({
    universityId: form.get("universityId"),
    facultyId: form.get("facultyId"),
    specializationId: form.get("specializationId"),
    academicYear: form.get("academicYear") || undefined,
    completed: form.getAll("completed"),
  });
  if (!parsed.success) return { error: "invalidProgram" };
  const d = parsed.data;

  // Verify the chain university → faculty → specialization and find the active plan.
  const spec = await db
    .select({ planId: schema.academicPlans.id })
    .from(schema.specializations)
    .innerJoin(schema.faculties, eq(schema.faculties.id, schema.specializations.facultyId))
    .innerJoin(schema.academicPlans, and(eq(schema.academicPlans.specializationId, schema.specializations.id), eq(schema.academicPlans.isActive, true)))
    .where(
      and(
        eq(schema.specializations.id, d.specializationId),
        eq(schema.faculties.id, d.facultyId),
        eq(schema.faculties.universityId, d.universityId),
      ),
    )
    .limit(1);
  if (spec.length === 0) return { error: "invalidProgram" };
  const planId = spec[0].planId;

  const planCourseIds = (
    await db.select({ id: schema.planCourses.courseId }).from(schema.planCourses).where(eq(schema.planCourses.planId, planId))
  ).map((r) => r.id);
  const completed = [...new Set(d.completed)].filter((id) => planCourseIds.includes(id));
  const bad = inconsistentCompletions(await loadPrereqGroups(planCourseIds), completed);
  if (bad.length > 0) {
    const codes = await db.select({ code: schema.courses.code }).from(schema.courses).where(inArray(schema.courses.id, bad));
    return { error: "inconsistent", errorParams: { courses: codes.map((c) => c.code).join("، ") } };
  }

  await db.transaction(async (tx) => {
    await tx
      .insert(schema.studentProfiles)
      .values({ userId: user.id, universityId: d.universityId, facultyId: d.facultyId, specializationId: d.specializationId, planId, academicYear: d.academicYear ?? null })
      .onConflictDoUpdate({
        target: schema.studentProfiles.userId,
        set: { universityId: d.universityId, facultyId: d.facultyId, specializationId: d.specializationId, planId, academicYear: d.academicYear ?? null },
      });
    await tx.delete(schema.studentCourses).where(eq(schema.studentCourses.userId, user.id));
    if (completed.length) {
      await tx.insert(schema.studentCourses).values(completed.map((courseId) => ({ userId: user.id, courseId, status: "completed" as const })));
    }
    await tx.update(schema.user).set({ onboardingCompleted: true }).where(eq(schema.user.id, user.id));
  });
  await audit({ actorId: user.id, action: "student.onboarding_completed", targetType: "user", targetId: user.id });
  redirect("/home");
}

export async function completeProfessorOnboardingAction() {
  const user = await assertUser(["professor"]);
  await db.update(schema.user).set({ onboardingCompleted: true }).where(eq(schema.user.id, user.id));
  redirect("/professor");
}
