import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { evaluatePlan, summarizeProgress, type CourseEvaluation, type PrereqGroupInput } from "./engine";

export async function getStudentProfile(userId: string) {
  return db.query.studentProfiles.findFirst({ where: eq(schema.studentProfiles.userId, userId) });
}

export async function loadPrereqGroups(courseIds: string[]): Promise<PrereqGroupInput[]> {
  if (courseIds.length === 0) return [];
  const rows = await db
    .select({
      groupId: schema.prerequisiteGroups.id,
      courseId: schema.prerequisiteGroups.courseId,
      kind: schema.prerequisiteGroups.kind,
      minRequired: schema.prerequisiteGroups.minRequired,
      requiredCourseId: schema.prerequisiteItems.requiredCourseId,
    })
    .from(schema.prerequisiteGroups)
    .innerJoin(schema.prerequisiteItems, eq(schema.prerequisiteItems.groupId, schema.prerequisiteGroups.id))
    .where(inArray(schema.prerequisiteGroups.courseId, courseIds));
  const map = new Map<string, PrereqGroupInput>();
  for (const r of rows) {
    const g = map.get(r.groupId) ?? { id: r.groupId, courseId: r.courseId, kind: r.kind, minRequired: r.minRequired, courseIds: [] };
    g.courseIds.push(r.requiredCourseId);
    map.set(r.groupId, g);
  }
  return [...map.values()];
}

export type PlanCourseView = {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  creditHours: number;
  category: "university" | "faculty" | "major";
  requirementType: "compulsory" | "elective";
  recommendedYear: number | null;
  recommendedSemester: number | null;
  isDemo: boolean;
  record: { status: "completed" | "in_progress"; source: "self_reported" | "verified" } | null;
  evaluation: CourseEvaluation;
};

export async function getPlanView(planId: string, userId: string) {
  const plan = await db.query.academicPlans.findFirst({ where: eq(schema.academicPlans.id, planId) });
  if (!plan) return null;
  const rows = await db
    .select({
      id: schema.courses.id,
      code: schema.courses.code,
      nameAr: schema.courses.nameAr,
      nameEn: schema.courses.nameEn,
      creditHours: schema.courses.creditHours,
      category: schema.courses.category,
      isDemo: schema.courses.isDemo,
      requirementType: schema.planCourses.requirementType,
      recommendedYear: schema.planCourses.recommendedYear,
      recommendedSemester: schema.planCourses.recommendedSemester,
    })
    .from(schema.planCourses)
    .innerJoin(schema.courses, eq(schema.courses.id, schema.planCourses.courseId))
    .where(eq(schema.planCourses.planId, planId))
    .orderBy(asc(schema.planCourses.sortOrder));

  const courseIds = rows.map((r) => r.id);
  const groups = await loadPrereqGroups(courseIds);
  const records = await db
    .select()
    .from(schema.studentCourses)
    .where(and(eq(schema.studentCourses.userId, userId), courseIds.length ? inArray(schema.studentCourses.courseId, courseIds) : undefined));

  const evaluation = evaluatePlan(rows, groups, records);
  const recordMap = new Map(records.map((r) => [r.courseId, r]));
  const courses: PlanCourseView[] = rows.map((r) => ({
    ...r,
    record: recordMap.has(r.id) ? { status: recordMap.get(r.id)!.status, source: recordMap.get(r.id)!.source } : null,
    evaluation: evaluation.get(r.id)!,
  }));
  return {
    plan,
    courses,
    groups,
    progress: summarizeProgress(rows, evaluation),
    byId: new Map(courses.map((c) => [c.id, c])),
  };
}

/**
 * Who can open a course's pages:
 * - students: courses in their own study plan;
 * - professors: courses they manage through an approved claim;
 * - admins: every course.
 */
export async function canAccessCourse(user: { id: string; role: string }, courseId: string) {
  if (user.role === "admin") return true;
  if (user.role === "professor") return professorManagesCourse(user.id, courseId);
  const profile = await getStudentProfile(user.id);
  if (!profile?.planId) return false;
  const row = await db.query.planCourses.findFirst({
    where: and(eq(schema.planCourses.planId, profile.planId), eq(schema.planCourses.courseId, courseId)),
  });
  return Boolean(row);
}

/** A professor manages a course only through an APPROVED claim while verified. */
export async function professorManagesCourse(userId: string, courseId: string) {
  const profile = await db.query.professorProfiles.findFirst({ where: eq(schema.professorProfiles.userId, userId) });
  if (profile?.verificationStatus !== "verified") return false;
  const claim = await db.query.courseClaims.findFirst({
    where: and(
      eq(schema.courseClaims.professorId, userId),
      eq(schema.courseClaims.courseId, courseId),
      eq(schema.courseClaims.status, "approved"),
    ),
  });
  return Boolean(claim);
}
