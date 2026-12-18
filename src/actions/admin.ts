"use server";
import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { assertUser } from "@/lib/session";
import { audit, recordModeration } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { deleteFile } from "@/lib/storage";
import { deleteMaterialFile, setMaterialStatus } from "@/lib/materials/service";
import { setDailyLimit } from "@/lib/settings";
import { findPrerequisiteCycle } from "@/lib/academic/engine";
import { loadPrereqGroups } from "@/lib/academic/queries";
import type { ActionState } from "./types";

/*
 * Every action here re-checks the ADMIN role on the server (never trusting the
 * browser) and leaves an audit / moderation trail.
 */

const uuid = z.uuid();
const note = z.string().trim().max(1000).optional().nullable();
const done = (...paths: string[]): ActionState => {
  for (const p of paths) revalidatePath(p);
  return { ok: true };
};

// ─── Materials ─────────────────────────────────────────────────────────────
export async function reviewMaterialAction(id: string, decision: "approved" | "rejected" | "removed", reviewNote?: string | null): Promise<ActionState> {
  const admin = await assertUser(["admin"]);
  if (!uuid.safeParse(id).success || !["approved", "rejected", "removed"].includes(decision)) return { error: "invalid" };
  const material = await setMaterialStatus(id, decision, admin.id, note.parse(reviewNote) ?? null);
  if (material.uploaderId && material.uploaderId !== admin.id && material.visibility === "shared") {
    await notify({
      userId: material.uploaderId,
      type: decision === "approved" ? "material_approved" : decision === "rejected" ? "material_rejected" : "material_removed",
      params: { title: material.title, note: reviewNote ?? "" },
      link: decision === "approved" ? `/courses/${material.courseId}/materials/${material.id}` : "/my-uploads",
    });
  }
  return done("/admin/moderation", "/admin");
}

// ─── Professors & claims ───────────────────────────────────────────────────
export async function reviewProfessorAction(userId: string, decision: "verified" | "rejected", reviewNote?: string | null): Promise<ActionState> {
  const admin = await assertUser(["admin"]);
  if (typeof userId !== "string" || !["verified", "rejected"].includes(decision)) return { error: "invalid" };
  const [row] = await db
    .update(schema.professorProfiles)
    .set({ verificationStatus: decision, reviewedBy: admin.id, reviewedAt: new Date(), reviewNote: note.parse(reviewNote) ?? null })
    .where(eq(schema.professorProfiles.userId, userId))
    .returning();
  if (!row) return { error: "invalid" };
  await recordModeration({ actorId: admin.id, targetType: "professor", targetId: userId, action: decision, note: reviewNote });
  await notify({ userId, type: decision === "verified" ? "professor_verified" : "professor_rejected", params: { note: reviewNote ?? "" }, link: "/professor" });
  return done("/admin/professors", "/admin");
}

export async function reviewClaimAction(id: string, decision: "approved" | "rejected", reviewNote?: string | null): Promise<ActionState> {
  const admin = await assertUser(["admin"]);
  if (!uuid.safeParse(id).success || !["approved", "rejected"].includes(decision)) return { error: "invalid" };
  const claim = await db.query.courseClaims.findFirst({ where: eq(schema.courseClaims.id, id) });
  if (!claim) return { error: "invalid" };
  if (decision === "approved") {
    const prof = await db.query.professorProfiles.findFirst({ where: eq(schema.professorProfiles.userId, claim.professorId) });
    if (prof?.verificationStatus !== "verified") return { error: "professorNotVerified" };
  }
  await db
    .update(schema.courseClaims)
    .set({ status: decision, reviewedBy: admin.id, reviewedAt: new Date(), reviewNote: note.parse(reviewNote) ?? null })
    .where(eq(schema.courseClaims.id, id));
  await recordModeration({ actorId: admin.id, targetType: "claim", targetId: id, action: decision, note: reviewNote });
  const course = await db.query.courses.findFirst({ where: eq(schema.courses.id, claim.courseId) });
  await notify({
    userId: claim.professorId,
    type: decision === "approved" ? "claim_approved" : "claim_rejected",
    params: { course: course ? `${course.code} ${course.nameEn}` : "", note: reviewNote ?? "" },
    link: "/professor",
  });
  return done("/admin/claims", "/admin");
}

// ─── Transcripts ───────────────────────────────────────────────────────────
/**
 * Verify or reject a transcript. Either way the FILE IS DELETED immediately
 * (retention policy); only the decision is kept. On verification, the
 * student's completed courses become "verified".
 */
export async function reviewTranscriptAction(id: string, decision: "approved" | "rejected", reviewNote?: string | null): Promise<ActionState> {
  const admin = await assertUser(["admin"]);
  if (!uuid.safeParse(id).success || !["approved", "rejected"].includes(decision)) return { error: "invalid" };
  const sub = await db.query.transcriptSubmissions.findFirst({ where: eq(schema.transcriptSubmissions.id, id) });
  if (!sub || sub.status !== "pending") return { error: "invalid" };
  if (sub.storageKey) await deleteFile(sub.storageKey);
  await db
    .update(schema.transcriptSubmissions)
    .set({ status: decision, reviewedBy: admin.id, reviewedAt: new Date(), reviewNote: note.parse(reviewNote) ?? null, storageKey: null, fileDeletedAt: new Date() })
    .where(eq(schema.transcriptSubmissions.id, id));
  if (decision === "approved") {
    await db
      .update(schema.studentCourses)
      .set({ source: "verified" })
      .where(and(eq(schema.studentCourses.userId, sub.userId), eq(schema.studentCourses.status, "completed")));
  }
  await db
    .update(schema.studentProfiles)
    .set({ verificationStatus: decision === "approved" ? "verified" : "rejected" })
    .where(eq(schema.studentProfiles.userId, sub.userId));
  await recordModeration({ actorId: admin.id, targetType: "transcript", targetId: id, action: decision, note: reviewNote });
  await notify({
    userId: sub.userId,
    type: decision === "approved" ? "transcript_verified" : "transcript_rejected",
    params: { note: reviewNote ?? "" },
    link: "/profile",
  });
  return done("/admin/transcripts", "/admin");
}

// ─── Reports & copyright ───────────────────────────────────────────────────
export async function resolveReportAction(id: string, decision: "resolved" | "dismissed", resolutionNote?: string | null, removeTarget = false): Promise<ActionState> {
  const admin = await assertUser(["admin"]);
  if (!uuid.safeParse(id).success || !["resolved", "dismissed"].includes(decision)) return { error: "invalid" };
  const report = await db.query.contentReports.findFirst({ where: eq(schema.contentReports.id, id) });
  if (!report) return { error: "invalid" };
  if (removeTarget && decision === "resolved") {
    if (report.targetType === "material" && uuid.safeParse(report.targetId).success) {
      await reviewMaterialAction(report.targetId, "removed", resolutionNote);
    } else if (report.targetType === "question" && uuid.safeParse(report.targetId).success) {
      await db.update(schema.practiceQuestions).set({ status: "removed" }).where(eq(schema.practiceQuestions.id, report.targetId));
      await recordModeration({ actorId: admin.id, targetType: "question", targetId: report.targetId, action: "removed", note: resolutionNote });
    }
  }
  await db
    .update(schema.contentReports)
    .set({ status: decision, resolvedBy: admin.id, resolvedAt: new Date(), resolutionNote: note.parse(resolutionNote) ?? null })
    .where(eq(schema.contentReports.id, id));
  await recordModeration({ actorId: admin.id, targetType: "report", targetId: id, action: decision, note: resolutionNote });
  if (report.reporterId) await notify({ userId: report.reporterId, type: "report_resolved" });
  return done("/admin/reports", "/admin");
}

export async function resolveCopyrightAction(id: string, decision: "resolved" | "dismissed", resolutionNote?: string | null, removeMaterial = false): Promise<ActionState> {
  const admin = await assertUser(["admin"]);
  if (!uuid.safeParse(id).success || !["resolved", "dismissed"].includes(decision)) return { error: "invalid" };
  const req = await db.query.copyrightRequests.findFirst({ where: eq(schema.copyrightRequests.id, id) });
  if (!req) return { error: "invalid" };
  if (removeMaterial && decision === "resolved" && req.materialId) await reviewMaterialAction(req.materialId, "removed", resolutionNote || "Copyright request");
  await db
    .update(schema.copyrightRequests)
    .set({ status: decision, resolvedBy: admin.id, resolvedAt: new Date(), resolutionNote: note.parse(resolutionNote) ?? null })
    .where(eq(schema.copyrightRequests.id, id));
  await recordModeration({ actorId: admin.id, targetType: "copyright", targetId: id, action: decision, note: resolutionNote });
  return done("/admin/copyright", "/admin");
}

// ─── Users ─────────────────────────────────────────────────────────────────
export async function setUserStatusAction(userId: string, status: "active" | "suspended"): Promise<ActionState> {
  const admin = await assertUser(["admin"]);
  if (userId === admin.id) return { error: "self" };
  if (!["active", "suspended"].includes(status)) return { error: "invalid" };
  await db.update(schema.user).set({ status }).where(eq(schema.user.id, userId));
  // Suspension ends every active session immediately.
  if (status === "suspended") await db.delete(schema.session).where(eq(schema.session.userId, userId));
  await audit({ actorId: admin.id, action: `user.${status === "suspended" ? "suspend" : "reactivate"}`, targetType: "user", targetId: userId });
  return done("/admin/users");
}

export async function setUserRoleAction(userId: string, role: "student" | "professor" | "admin"): Promise<ActionState> {
  const admin = await assertUser(["admin"]);
  if (userId === admin.id) return { error: "self" };
  if (!["student", "professor", "admin"].includes(role)) return { error: "invalid" };
  await db.update(schema.user).set({ role }).where(eq(schema.user.id, userId));
  if (role === "professor") {
    await db.insert(schema.professorProfiles).values({ userId, verificationStatus: "pending" }).onConflictDoNothing();
  }
  await db.delete(schema.session).where(eq(schema.session.userId, userId));
  await audit({ actorId: admin.id, action: "user.role_change", targetType: "user", targetId: userId, metadata: { role } });
  return done("/admin/users");
}

/** Completes a user's deletion request: uploads, transcripts and the account are removed. */
export async function completeDeletionAction(userId: string): Promise<ActionState> {
  const admin = await assertUser(["admin"]);
  if (userId === admin.id) return { error: "self" };
  const target = await db.query.user.findFirst({ where: eq(schema.user.id, userId) });
  if (!target?.deletionRequestedAt) return { error: "invalid" };
  const mats = await db.select({ id: schema.materials.id }).from(schema.materials).where(eq(schema.materials.uploaderId, userId));
  for (const m of mats) await deleteMaterialFile(m.id);
  const transcripts = await db.select().from(schema.transcriptSubmissions).where(eq(schema.transcriptSubmissions.userId, userId));
  for (const t of transcripts) if (t.storageKey) await deleteFile(t.storageKey);
  await db.delete(schema.user).where(eq(schema.user.id, userId));
  await audit({ actorId: admin.id, action: "user.deleted", targetType: "user", targetId: userId });
  return done("/admin/users");
}

// ─── AI settings ───────────────────────────────────────────────────────────
export async function setDailyLimitAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await assertUser(["admin"]);
  const n = z.coerce.number().int().min(0).max(10000).safeParse(formData.get("limit"));
  if (!n.success) return { fieldErrors: { limit: "invalid" } };
  await setDailyLimit(n.data);
  await audit({ actorId: admin.id, action: "settings.ai_daily_limit", metadata: { value: n.data } });
  return done("/admin/ai");
}

// ─── Academic data ─────────────────────────────────────────────────────────
const courseSchema = z.object({
  id: z.uuid().optional(),
  code: z.string().trim().min(2).max(20),
  nameAr: z.string().trim().min(2).max(160),
  nameEn: z.string().trim().min(2).max(160),
  descriptionAr: z.string().trim().max(2000).optional(),
  descriptionEn: z.string().trim().max(2000).optional(),
  creditHours: z.coerce.number().int().min(0).max(12),
  category: z.enum(["university", "faculty", "major"]),
  isDemo: z.enum(["demo", "verified"]),
  sourceNote: z.string().trim().max(500).optional(),
});

/**
 * Edit course details. Marking a course "verified" requires a source note so
 * official data can always be traced back to where it came from.
 */
export async function saveCourseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await assertUser(["admin"]);
  const parsed = courseSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = "invalid";
    return { fieldErrors };
  }
  const d = parsed.data;
  if (d.isDemo === "verified" && !d.sourceNote) return { fieldErrors: { sourceNote: "sourceRequired" } };
  const values = {
    code: d.code,
    nameAr: d.nameAr,
    nameEn: d.nameEn,
    descriptionAr: d.descriptionAr || null,
    descriptionEn: d.descriptionEn || null,
    creditHours: d.creditHours,
    category: d.category,
    isDemo: d.isDemo === "demo",
  };
  if (!d.id) return { error: "invalid" };
  await db.update(schema.courses).set(values).where(eq(schema.courses.id, d.id));
  await audit({ actorId: admin.id, action: "academic.course_update", targetType: "course", targetId: d.id, metadata: { ...values, sourceNote: d.sourceNote ?? null } });
  return done("/admin/academic", `/admin/academic/${d.id}`);
}

/** Add a prerequisite / co-requisite group, refusing anything that would create a cycle. */
export async function addPrereqGroupAction(courseId: string, kind: "prerequisite" | "corequisite", requiredIds: string[], minRequired: number): Promise<ActionState> {
  const admin = await assertUser(["admin"]);
  const ids = [...new Set(requiredIds)].filter((x) => uuid.safeParse(x).success && x !== courseId);
  if (!uuid.safeParse(courseId).success || ids.length === 0 || !["prerequisite", "corequisite"].includes(kind)) return { error: "invalid" };
  const min = Math.max(1, Math.min(ids.length, Math.floor(minRequired) || 1));
  const existing = await db.select({ id: schema.courses.id }).from(schema.courses).where(inArray(schema.courses.id, ids));
  if (existing.length !== ids.length) return { error: "invalid" };

  // Cycle check over the whole prerequisite graph including the new edge.
  const all = await db.select({ courseId: schema.prerequisiteGroups.courseId }).from(schema.prerequisiteGroups);
  const groups = await loadPrereqGroups([...new Set([...all.map((g) => g.courseId), courseId])]);
  const cycle = findPrerequisiteCycle([...groups, { id: "new", courseId, kind, minRequired: min, courseIds: ids }]);
  if (cycle) return { error: "cycle", data: { cycle } };

  const [g] = await db.insert(schema.prerequisiteGroups).values({ courseId, kind, minRequired: min }).returning();
  await db.insert(schema.prerequisiteItems).values(ids.map((requiredCourseId) => ({ groupId: g.id, requiredCourseId })));
  await audit({ actorId: admin.id, action: "academic.prereq_add", targetType: "course", targetId: courseId, metadata: { kind, ids, min } });
  return done(`/admin/academic/${courseId}`);
}

export async function removePrereqGroupAction(groupId: string): Promise<ActionState> {
  const admin = await assertUser(["admin"]);
  if (!uuid.safeParse(groupId).success) return { error: "invalid" };
  const [g] = await db.delete(schema.prerequisiteGroups).where(eq(schema.prerequisiteGroups.id, groupId)).returning();
  if (!g) return { error: "invalid" };
  await audit({ actorId: admin.id, action: "academic.prereq_remove", targetType: "course", targetId: g.courseId, metadata: { groupId } });
  return done(`/admin/academic/${g.courseId}`);
}
