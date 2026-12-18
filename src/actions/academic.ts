"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { assertUser } from "@/lib/session";
import { getPlanView, getStudentProfile } from "@/lib/academic/queries";
import type { ActionState } from "./types";

const input = z.object({ courseId: z.uuid(), status: z.enum(["completed", "in_progress", "none"]) });

/**
 * Students update their own (self-reported) record. Rules:
 *  - only courses in their plan
 *  - "completed" requires prerequisites to be completed
 *  - removing a completion is blocked while dependent courses are completed
 *  - admin-verified records cannot be changed by the student
 */
export async function updateCourseRecordAction(courseId: string, status: "completed" | "in_progress" | "none"): Promise<ActionState> {
  const user = await assertUser(["student"]);
  const parsed = input.safeParse({ courseId, status });
  if (!parsed.success) return { error: "generic" };
  const profile = await getStudentProfile(user.id);
  if (!profile?.planId) return { error: "generic" };
  const view = await getPlanView(profile.planId, user.id);
  const course = view?.byId.get(courseId);
  if (!view || !course) return { error: "forbidden" };
  if (course.record?.source === "verified") return { error: "verifiedLocked" };

  if (status === "completed" && course.evaluation.missing.length > 0) return { error: "cannotComplete" };
  if (status !== "completed" && course.record?.status === "completed") {
    const dependents = view.groups.filter(
      (g) => g.kind === "prerequisite" && g.courseIds.includes(courseId) && view.byId.get(g.courseId)?.record?.status === "completed",
    );
    if (dependents.length > 0) return { error: "hasDependents" };
  }

  if (status === "none") {
    await db.delete(schema.studentCourses).where(and(eq(schema.studentCourses.userId, user.id), eq(schema.studentCourses.courseId, courseId)));
  } else {
    await db
      .insert(schema.studentCourses)
      .values({ userId: user.id, courseId, status, source: "self_reported" })
      .onConflictDoUpdate({ target: [schema.studentCourses.userId, schema.studentCourses.courseId], set: { status, source: "self_reported" } });
    // A self-reported change means the record is no longer fully verified.
    if (profile.verificationStatus === "verified") {
      await db.update(schema.studentProfiles).set({ verificationStatus: "unverified" }).where(eq(schema.studentProfiles.userId, user.id));
    }
  }
  revalidatePath("/plan");
  revalidatePath("/home");
  return { ok: true };
}
