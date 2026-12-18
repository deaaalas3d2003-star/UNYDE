"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { assertUser } from "@/lib/session";
import { env } from "@/lib/env";
import { canAccessCourse } from "@/lib/academic/queries";
import { createMaterial, deleteMaterialFile } from "@/lib/materials/service";
import { FileRejected } from "@/lib/files/validate";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import type { ActionState } from "./types";

const optInt = z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(1).max(99).nullable());
const optText = (max: number) => z.preprocess((v) => (typeof v === "string" && v.trim() ? v.trim() : null), z.string().max(max).nullable());

const uploadSchema = z.object({
  courseId: z.uuid(),
  title: z.string().trim().min(2, "titleRequired").max(160),
  description: optText(1000),
  kind: z.enum(schema.materialKindEnum.enumValues),
  chapter: optInt,
  lectureNumber: optInt,
  semesterLabel: optText(60),
  academicYear: optText(20),
  examType: optText(60),
  visibility: z.enum(["shared", "private"]),
  rights: z.literal("on", { error: "rightsRequired" }),
});

/**
 * Upload a material. Students may share notes (reviewed) or keep private notes;
 * professors upload to courses they manage (always reviewed); admins anywhere.
 * Nothing shared becomes visible or AI-searchable until an admin approves it.
 */
export async function uploadMaterialAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await assertUser();
  const parsed = uploadSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0]);
      fieldErrors[k] = issue.message === "titleRequired" || issue.message === "rightsRequired" ? issue.message : "invalid";
    }
    return { fieldErrors };
  }
  const input = parsed.data;
  if (!(await canAccessCourse(user, input.courseId))) return { error: "forbidden" };
  // Professors share with their students; "private" is a student feature.
  const visibility = user.role === "student" ? input.visibility : "shared";

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { fieldErrors: { file: "empty" } };
  if (!(await rateLimit(`upload:${user.id}`, 20, 3600))) return { error: "rateLimited" };

  try {
    const data = Buffer.from(await file.arrayBuffer());
    const material = await createMaterial({
      courseId: input.courseId,
      uploaderId: user.id,
      filename: file.name,
      data,
      title: input.title,
      description: input.description,
      kind: input.kind,
      chapter: input.chapter,
      lectureNumber: input.lectureNumber,
      semesterLabel: input.semesterLabel,
      academicYear: input.academicYear,
      examType: input.examType,
      visibility,
      rightsDeclaration: true,
    });
    await audit({ actorId: user.id, action: "material.upload", targetType: "material", targetId: material.id, metadata: { visibility } });
    revalidatePath(`/courses/${input.courseId}/materials`);
    revalidatePath("/my-uploads");
    return { ok: true, data: { id: material.id, visibility, extraction: material.extractionStatus } };
  } catch (err) {
    if (err instanceof FileRejected) return { fieldErrors: { file: err.reason }, errorParams: { max: env.MAX_UPLOAD_MB } };
    if (err instanceof Error && err.message === "infected") return { fieldErrors: { file: "infected" } };
    console.error("upload failed", err);
    return { error: "generic" };
  }
}

/**
 * Owners can delete their own uploads while private, pending or rejected.
 * Approved shared files are part of the course — removal goes through an admin.
 */
export async function deleteOwnMaterialAction(materialId: string): Promise<ActionState> {
  const user = await assertUser();
  if (!z.uuid().safeParse(materialId).success) return { error: "generic" };
  const m = await db.query.materials.findFirst({ where: eq(schema.materials.id, materialId) });
  if (!m || m.uploaderId !== user.id) return { error: "forbidden" };
  if (m.visibility === "shared" && m.status === "approved") return { error: "forbidden" };
  await deleteMaterialFile(m.id);
  await audit({ actorId: user.id, action: "material.delete_own", targetType: "material", targetId: m.id });
  revalidatePath(`/courses/${m.courseId}/materials`);
  revalidatePath("/my-uploads");
  return { ok: true };
}

const reportSchema = z.object({
  targetType: z.enum(["material", "question", "chat_message", "course", "user"]),
  targetId: z.string().min(1).max(64),
  reason: z.enum(schema.reportReasonEnum.enumValues),
  details: optText(2000),
});

export async function reportContentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await assertUser();
  const parsed = reportSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };
  if (!(await rateLimit(`report:${user.id}`, 20, 3600))) return { error: "rateLimited" };
  await db.insert(schema.contentReports).values({ reporterId: user.id, ...parsed.data });
  return { ok: true };
}

const copyrightSchema = z.object({
  claimantName: z.string().trim().min(2, "required").max(120),
  claimantEmail: z.email("email").max(200),
  materialUrl: optText(500),
  workDescription: z.string().trim().min(3, "required").max(1000),
  details: z.string().trim().min(10, "required").max(4000),
  goodFaith: z.literal("on", { error: "goodFaith" }),
});

/** Public copyright / takedown request (no account needed). */
export async function submitCopyrightAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = copyrightSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = ["required", "email", "goodFaith"].includes(i.message) ? i.message : "required";
    return { fieldErrors };
  }
  if (!(await rateLimit(`copyright:${await clientIp()}`, 5, 3600))) return { error: "rateLimited" };
  const id = parsed.data.materialUrl?.match(/materials\/([0-9a-f-]{36})/i)?.[1] ?? null;
  const material = id ? await db.query.materials.findFirst({ where: eq(schema.materials.id, id), columns: { id: true } }) : null;
  await db.insert(schema.copyrightRequests).values({
    claimantName: parsed.data.claimantName,
    claimantEmail: parsed.data.claimantEmail,
    materialId: material?.id ?? null,
    workDescription: parsed.data.workDescription,
    details: parsed.data.materialUrl ? `${parsed.data.details}\n\nURL: ${parsed.data.materialUrl}` : parsed.data.details,
    goodFaith: true,
  });
  return { ok: true };
}
