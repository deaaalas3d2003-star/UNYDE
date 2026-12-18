import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { embedPassages } from "@/lib/rag/embeddings";

export async function courseByCode(code: string) {
  const c = await db.query.courses.findFirst({ where: eq(schema.courses.code, code) });
  if (!c) throw new Error(`course ${code} missing — is the test DB seeded?`);
  return c;
}

export async function userByEmail(email: string) {
  const u = await db.query.user.findFirst({ where: eq(schema.user.email, email) });
  if (!u) throw new Error(`user ${email} missing`);
  return u;
}

let n = 0;
export async function makeUser(role: "student" | "professor" | "admin", extra: Partial<typeof schema.user.$inferInsert> = {}) {
  const id = `test-${role}-${Date.now()}-${n++}`;
  await db.insert(schema.user).values({ id, name: id, email: `${id}@test.local`, role, ...extra });
  return { id, role };
}

/** A course that is NOT in the given plan (for "other course" checks). */
export async function courseOutsidePlan(planId: string) {
  const rows = (await db.execute(sql`
    SELECT c.id, c.code FROM courses c
    WHERE NOT EXISTS (SELECT 1 FROM plan_courses pc WHERE pc.plan_id = ${planId} AND pc.course_id = c.id)
    LIMIT 1`)) as unknown as { id: string; code: string }[];
  if (!rows[0]) throw new Error("no course outside the plan");
  return rows[0];
}

/**
 * Inserts a material with one page AND writes its chunk straight into the
 * retrieval index, even when the material is not approved/shared. This
 * simulates a stale or corrupted index so tests prove that retrieval itself
 * filters by status, visibility and course, not only the indexer.
 */
export async function plantMaterial(opts: {
  courseId: string;
  uploaderId: string | null;
  title: string;
  text: string;
  status: "pending" | "approved" | "rejected" | "removed";
  visibility: "shared" | "private";
  extractionStatus?: "ready" | "failed" | "pending";
}) {
  const [m] = await db
    .insert(schema.materials)
    .values({
      courseId: opts.courseId,
      uploaderId: opts.uploaderId,
      title: opts.title,
      status: opts.status,
      visibility: opts.visibility,
      storageKey: `test/${opts.title}`,
      originalFilename: `${opts.title}.txt`,
      fileType: "txt",
      mimeType: "text/plain",
      sizeBytes: opts.text.length,
      sha256: "0".repeat(64),
      pageCount: 1,
      locationUnit: "section",
      extractionStatus: opts.extractionStatus ?? "ready",
      rightsDeclaration: true,
    })
    .returning();
  await db.insert(schema.materialPages).values({ materialId: m.id, pageNumber: 1, heading: opts.title, text: opts.text });
  const [vec] = await embedPassages([`${opts.title}\n${opts.text}`]);
  await db.insert(schema.documentChunks).values({
    materialId: m.id,
    courseId: opts.courseId,
    chunkIndex: 0,
    pageNumber: 1,
    locationUnit: "section",
    heading: opts.title,
    content: opts.text,
    embedding: vec,
  });
  return m;
}

export async function clearUsage(userId: string) {
  await db.delete(schema.aiUsage).where(and(eq(schema.aiUsage.userId, userId)));
}
