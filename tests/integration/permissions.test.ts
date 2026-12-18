import { beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { canAccessCourse, professorManagesCourse } from "@/lib/academic/queries";
import { getMaterialForUser, listCourseMaterials } from "@/lib/courses/queries";
import { listPracticeQuestions } from "@/lib/practice/service";
import type { CurrentUser } from "@/lib/session";
import { courseByCode, courseOutsidePlan, makeUser, plantMaterial, userByEmail } from "../support/fixtures";

const as = (u: { id: string; role: string }) => u as unknown as CurrentUser;

let courseId: string;
let outsideCourseId: string;
let student: { id: string; role: string };
let otherStudent: { id: string; role: string };
let admin: { id: string; role: string };
let prof: { id: string; role: string };
let pendingOfOther: string;
let ownPending: string;
let removedOwn: string;
let approvedOutside: string;
let privateOfOther: string;

beforeAll(async () => {
  courseId = (await courseByCode("DEMO-F101")).id;
  const s = await userByEmail("student.demo@unyde.local");
  student = { id: s.id, role: "student" };
  const profile = await db.query.studentProfiles.findFirst({ where: eq(schema.studentProfiles.userId, s.id) });
  outsideCourseId = (await courseOutsidePlan(profile!.planId!)).id;
  const a = await userByEmail("admin@unyde.local");
  admin = { id: a.id, role: "admin" };
  const p = await userByEmail("prof.demo@unyde.local");
  prof = { id: p.id, role: "professor" };
  otherStudent = await makeUser("student");
  await db.insert(schema.studentProfiles).values({ userId: otherStudent.id, planId: profile!.planId });

  const base = { courseId, text: "permission fixture text" };
  pendingOfOther = (await plantMaterial({ ...base, uploaderId: otherStudent.id, title: "other-pending", status: "pending", visibility: "shared" })).id;
  privateOfOther = (await plantMaterial({ ...base, uploaderId: otherStudent.id, title: "other-private", status: "approved", visibility: "private" })).id;
  ownPending = (await plantMaterial({ ...base, uploaderId: student.id, title: "own-pending", status: "pending", visibility: "shared" })).id;
  removedOwn = (await plantMaterial({ ...base, uploaderId: student.id, title: "own-removed", status: "removed", visibility: "shared" })).id;
  approvedOutside = (await plantMaterial({ ...base, courseId: outsideCourseId, uploaderId: null, title: "outside", status: "approved", visibility: "shared" })).id;
});

describe("course access", () => {
  it("students open only courses in their plan", async () => {
    expect(await canAccessCourse(student, courseId)).toBe(true);
    expect(await canAccessCourse(student, outsideCourseId)).toBe(false);
  });

  it("admins open every course", async () => {
    expect(await canAccessCourse(admin, outsideCourseId)).toBe(true);
  });

  it("professors manage a course only with an approved claim while verified", async () => {
    const claimed = await db.query.courseClaims.findFirst({ where: eq(schema.courseClaims.professorId, prof.id) });
    expect(claimed?.status).toBe("approved");
    expect(await professorManagesCourse(prof.id, claimed!.courseId)).toBe(true);
    expect(await canAccessCourse(prof, outsideCourseId === claimed!.courseId ? courseId : outsideCourseId)).toBe(false);

    const newProf = await makeUser("professor");
    await db.insert(schema.professorProfiles).values({ userId: newProf.id, verificationStatus: "pending" });
    await db.insert(schema.courseClaims).values({ professorId: newProf.id, courseId: claimed!.courseId, status: "approved", evidence: "test" });
    expect(await canAccessCourse(newProf, claimed!.courseId)).toBe(false); // not verified yet
  });
});

describe("material access", () => {
  it("hides other students' pending and private uploads", async () => {
    expect(await getMaterialForUser(as(student), pendingOfOther)).toBeNull();
    expect(await getMaterialForUser(as(student), privateOfOther)).toBeNull();
  });

  it("lets uploaders follow their own pending upload, but not after removal", async () => {
    expect(await getMaterialForUser(as(student), ownPending)).not.toBeNull();
    expect(await getMaterialForUser(as(student), removedOwn)).toBeNull();
  });

  it("hides approved files of courses outside the student's plan", async () => {
    expect(await getMaterialForUser(as(student), approvedOutside)).toBeNull();
  });

  it("lets admins open anything for moderation", async () => {
    expect(await getMaterialForUser(as(admin), pendingOfOther)).not.toBeNull();
  });

  it("lists approved files plus only the viewer's own uploads", async () => {
    const ids = (await listCourseMaterials(courseId, student.id)).map((m) => m.id);
    expect(ids).toContain(ownPending);
    expect(ids).not.toContain(pendingOfOther);
    expect(ids).not.toContain(privateOfOther);
    expect(ids).not.toContain(removedOwn);
  });

  it("rejects malformed ids without querying", async () => {
    expect(await getMaterialForUser(as(admin), "../../etc/passwd")).toBeNull();
  });
});

describe("practice privacy", () => {
  it("never sends correct answers to the client list and hides other students' generated questions", async () => {
    const qs = await listPracticeQuestions(courseId, student.id);
    expect(qs.length).toBeGreaterThan(0);
    for (const q of qs) {
      expect(q).not.toHaveProperty("correctAnswer");
      expect(q).not.toHaveProperty("explanation");
    }
    const mat = await db.query.materials.findFirst({ where: eq(schema.materials.courseId, courseId) });
    const [mine] = await db
      .insert(schema.practiceQuestions)
      .values({ courseId, materialId: mat!.id, ownerId: otherStudent.id, type: "true_false", difficulty: "easy", prompt: "private q", correctAnswer: "true", explanation: "x", status: "approved", source: "ai_generated" })
      .returning();
    const visible = (await listPracticeQuestions(courseId, student.id)).map((q) => q.id);
    expect(visible).not.toContain(mine.id);
  });
});
