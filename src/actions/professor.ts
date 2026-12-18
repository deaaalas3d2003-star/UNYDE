"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { assertUser } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import type { ActionState } from "./types";

const claimSchema = z.object({
  courseId: z.uuid("required"),
  evidence: z.string().trim().min(10, "required").max(2000),
});

/** Verified professors request to manage a course. An admin must approve it. */
export async function submitClaimAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await assertUser(["professor"]);
  const profile = await db.query.professorProfiles.findFirst({ where: eq(schema.professorProfiles.userId, user.id) });
  if (profile?.verificationStatus !== "verified") return { error: "notVerified" };
  const parsed = claimSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = "required";
    return { fieldErrors };
  }
  if (!(await rateLimit(`claim:${user.id}`, 20, 3600))) return { error: "rateLimited" };
  const course = await db.query.courses.findFirst({ where: eq(schema.courses.id, parsed.data.courseId) });
  if (!course) return { fieldErrors: { courseId: "required" } };
  const existing = await db.query.courseClaims.findFirst({
    where: and(eq(schema.courseClaims.professorId, user.id), eq(schema.courseClaims.courseId, course.id)),
  });
  if (existing && existing.status !== "rejected") return { error: "duplicate" };
  if (existing) {
    await db
      .update(schema.courseClaims)
      .set({ status: "pending", evidence: parsed.data.evidence, reviewedAt: null, reviewedBy: null, reviewNote: null })
      .where(eq(schema.courseClaims.id, existing.id));
  } else {
    await db.insert(schema.courseClaims).values({ professorId: user.id, courseId: course.id, evidence: parsed.data.evidence });
  }
  await audit({ actorId: user.id, action: "claim.submit", targetType: "course", targetId: course.id });
  revalidatePath("/professor/claims");
  return { ok: true };
}
