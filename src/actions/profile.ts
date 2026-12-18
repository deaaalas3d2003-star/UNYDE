"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { assertUser } from "@/lib/session";
import { auth } from "@/lib/auth";
import { env } from "@/lib/env";
import { putFile } from "@/lib/storage";
import { FileRejected, validateTranscriptFile } from "@/lib/files/validate";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import type { ActionState } from "./types";

/**
 * Transcript for verifying self-reported courses. Stored privately; visible
 * to administrators only; the file is deleted as soon as it is reviewed.
 */
export async function uploadTranscriptAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await assertUser(["student"]);
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { fieldErrors: { file: "empty" } };
  if (!(await rateLimit(`transcript:${user.id}`, 5, 24 * 3600))) return { error: "rateLimited" };
  const pending = await db.query.transcriptSubmissions.findFirst({
    where: and(eq(schema.transcriptSubmissions.userId, user.id), eq(schema.transcriptSubmissions.status, "pending")),
  });
  if (pending) return { error: "alreadyPending" };
  try {
    const data = Buffer.from(await file.arrayBuffer());
    const info = validateTranscriptFile(file.name, data, env.MAX_UPLOAD_MB * 1024 * 1024);
    const key = await putFile("transcripts", data, info.type);
    const [row] = await db.insert(schema.transcriptSubmissions).values({ userId: user.id, storageKey: key, mimeType: info.mime }).returning();
    await db.update(schema.studentProfiles).set({ verificationStatus: "pending" }).where(eq(schema.studentProfiles.userId, user.id));
    await audit({ actorId: user.id, action: "transcript.upload", targetType: "transcript", targetId: row.id });
    revalidatePath("/profile");
    return { ok: true };
  } catch (err) {
    if (err instanceof FileRejected) return { fieldErrors: { file: err.reason === "bad_type" ? "bad_type_transcript" : err.reason }, errorParams: { max: env.MAX_UPLOAD_MB } };
    console.error("transcript upload failed", err);
    return { error: "generic" };
  }
}

const prefs = z.object({
  notifyEmail: z.boolean(),
  notifyPush: z.boolean(),
  aiLanguage: z.enum(["auto", "ar", "en"]),
});

export async function updatePreferencesAction(input: z.input<typeof prefs>): Promise<ActionState> {
  const user = await assertUser();
  const parsed = prefs.safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  await db
    .insert(schema.studentProfiles)
    .values({ userId: user.id, ...parsed.data })
    .onConflictDoUpdate({ target: schema.studentProfiles.userId, set: parsed.data });
  revalidatePath("/settings");
  return { ok: true };
}

const pwd = z
  .object({
    currentPassword: z.string().min(1, "required"),
    newPassword: z.string().min(8, "passwordShort").max(128),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "passwordMismatch" });

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await assertUser();
  const parsed = pwd.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
    return { fieldErrors };
  }
  if (!(await rateLimit(`pwd:${user.id}`, 5, 900))) return { error: "rateLimited" };
  try {
    await auth.api.changePassword({
      body: { currentPassword: parsed.data.currentPassword, newPassword: parsed.data.newPassword, revokeOtherSessions: true },
      headers: await headers(),
    });
  } catch {
    return { fieldErrors: { currentPassword: "wrongPassword" } };
  }
  await audit({ actorId: user.id, action: "user.change_password", targetType: "user", targetId: user.id });
  return { ok: true };
}

/** Records a deletion request; an administrator completes it (and the user is told the timeline). */
export async function requestDeletionAction(): Promise<ActionState> {
  const user = await assertUser();
  await db.update(schema.user).set({ deletionRequestedAt: new Date() }).where(eq(schema.user.id, user.id));
  await audit({ actorId: user.id, action: "user.deletion_requested", targetType: "user", targetId: user.id });
  revalidatePath("/settings");
  return { ok: true };
}

export async function cancelDeletionAction(): Promise<ActionState> {
  const user = await assertUser();
  await db.update(schema.user).set({ deletionRequestedAt: null }).where(eq(schema.user.id, user.id));
  await audit({ actorId: user.id, action: "user.deletion_cancelled", targetType: "user", targetId: user.id });
  revalidatePath("/settings");
  return { ok: true };
}

const sub = z.object({ endpoint: z.url().max(1000), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) });

export async function savePushSubscriptionAction(input: unknown): Promise<ActionState> {
  const user = await assertUser();
  const parsed = sub.safeParse(input);
  if (!parsed.success || !parsed.data.endpoint.startsWith("https://")) return { error: "invalid" };
  await db
    .insert(schema.pushSubscriptions)
    .values({ userId: user.id, endpoint: parsed.data.endpoint, p256dh: parsed.data.keys.p256dh, auth: parsed.data.keys.auth })
    .onConflictDoUpdate({ target: schema.pushSubscriptions.endpoint, set: { userId: user.id, p256dh: parsed.data.keys.p256dh, auth: parsed.data.keys.auth } });
  return { ok: true };
}

export async function removePushSubscriptionAction(endpoint: string): Promise<ActionState> {
  const user = await assertUser();
  await db.delete(schema.pushSubscriptions).where(and(eq(schema.pushSubscriptions.userId, user.id), eq(schema.pushSubscriptions.endpoint, String(endpoint))));
  return { ok: true };
}

export async function markNotificationsReadAction(id?: string): Promise<ActionState> {
  const user = await assertUser();
  const where = id && z.uuid().safeParse(id).success
    ? and(eq(schema.notifications.userId, user.id), eq(schema.notifications.id, id))
    : eq(schema.notifications.userId, user.id);
  await db.update(schema.notifications).set({ readAt: new Date() }).where(where);
  revalidatePath("/", "layout");
  return { ok: true };
}
