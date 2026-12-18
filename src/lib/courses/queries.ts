import "server-only";
import { and, asc, desc, eq, isNull, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { canAccessCourse } from "@/lib/academic/queries";
import type { CurrentUser } from "@/lib/session";

/** The course row, or null when it doesn't exist OR the user may not open it. */
export async function getCourseForUser(user: CurrentUser, courseId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) return null;
  const course = await db.query.courses.findFirst({ where: eq(schema.courses.id, courseId) });
  if (!course) return null;
  if (!(await canAccessCourse(user, courseId))) return null;
  return course;
}

/**
 * Materials listed on a course page: approved + shared files, plus the
 * user's own uploads (any status, so they can follow their review).
 */
export async function listCourseMaterials(courseId: string, userId: string) {
  return db
    .select({
      id: schema.materials.id,
      title: schema.materials.title,
      description: schema.materials.description,
      kind: schema.materials.kind,
      chapter: schema.materials.chapter,
      lectureNumber: schema.materials.lectureNumber,
      fileType: schema.materials.fileType,
      sizeBytes: schema.materials.sizeBytes,
      pageCount: schema.materials.pageCount,
      locationUnit: schema.materials.locationUnit,
      status: schema.materials.status,
      visibility: schema.materials.visibility,
      extractionStatus: schema.materials.extractionStatus,
      isDemo: schema.materials.isDemo,
      uploaderId: schema.materials.uploaderId,
      createdAt: schema.materials.createdAt,
    })
    .from(schema.materials)
    .where(
      and(
        eq(schema.materials.courseId, courseId),
        or(
          and(eq(schema.materials.status, "approved"), eq(schema.materials.visibility, "shared")),
          and(eq(schema.materials.uploaderId, userId), sql`${schema.materials.status} <> 'removed'`),
        ),
      ),
    )
    .orderBy(asc(schema.materials.chapter), asc(schema.materials.lectureNumber), desc(schema.materials.createdAt));
}

/**
 * The single permission rule for opening a material (viewer and file download):
 * - admins: any material;
 * - the uploader: their own file (unless removed by moderation);
 * - anyone who can open the course: only approved AND shared files.
 */
export async function getMaterialForUser(user: CurrentUser, materialId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(materialId)) return null;
  const m = await db.query.materials.findFirst({ where: eq(schema.materials.id, materialId) });
  if (!m) return null;
  if (user.role === "admin") return m;
  if (m.uploaderId === user.id && m.status !== "removed") return m;
  if (m.status !== "approved" || m.visibility !== "shared") return null;
  if (!(await canAccessCourse(user, m.courseId))) return null;
  return m;
}

export async function getMaterialPages(materialId: string) {
  return db
    .select({ number: schema.materialPages.pageNumber, heading: schema.materialPages.heading, text: schema.materialPages.text })
    .from(schema.materialPages)
    .where(eq(schema.materialPages.materialId, materialId))
    .orderBy(asc(schema.materialPages.pageNumber));
}

export async function countCoursePractice(courseId: string) {
  const [r] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.practiceQuestions)
    .where(and(eq(schema.practiceQuestions.courseId, courseId), eq(schema.practiceQuestions.status, "approved"), isNull(schema.practiceQuestions.ownerId)));
  return r?.n ?? 0;
}
