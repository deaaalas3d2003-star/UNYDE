"use server";
import { APIError } from "better-auth/api";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { auth, studentIdRegex } from "@/lib/auth";
import { env } from "@/lib/env";
import { LOCALE_COOKIE, isLocale } from "@/i18n/config";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { homePathFor, type Role } from "@/lib/session";
import type { ActionState } from "./types";

const password = z.string().min(8, "passwordShort").max(128);
const name = z.string().trim().min(2, "nameShort").max(80);

function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = String(issue.path[0]);
    out[key] ??= issue.message.startsWith("Invalid") || issue.message.includes(" ") ? "invalid" : issue.message;
  }
  return out;
}

async function currentLocale() {
  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(c) ? c : "ar";
}

function mapAuthError(e: unknown): ActionState {
  if (e instanceof APIError) {
    const code = String((e.body as { code?: string } | undefined)?.code ?? "");
    if (code.includes("USERNAME") && code.includes("TAKEN")) return { fieldErrors: { studentId: "studentIdTaken" } };
    if (code.includes("USER_ALREADY_EXISTS") || code.includes("EMAIL")) return { fieldErrors: { email: "emailTaken" } };
    if (code.includes("INVALID_USERNAME") || code.includes("INVALID_EMAIL_OR_PASSWORD") || code.includes("INVALID")) {
      return { error: "invalidCredentials" };
    }
    if (e.status === "TOO_MANY_REQUESTS") return { error: "rateLimited" };
  }
  return { error: "generic" };
}

const studentSchema = z.object({
  name,
  studentId: z.string().trim().regex(studentIdRegex, "studentIdFormat"),
  email: z.string().trim().toLowerCase().email("emailInvalid"),
  password,
  acceptTerms: z.literal("on", { message: "acceptTerms" }),
});

export async function signUpStudentAction(_: ActionState, form: FormData): Promise<ActionState> {
  if (!(await rateLimit(`signup:${await clientIp()}`, 5, 600))) return { error: "rateLimited" };
  const parsed = studentSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  try {
    const res = await auth.api.signUpEmail({
      body: { name: d.name, email: d.email, password: d.password, username: d.studentId },
      headers: await headers(),
    });
    await db.update(schema.user).set({ role: "student", locale: await currentLocale() }).where(eq(schema.user.id, res.user.id));
    await db.insert(schema.studentProfiles).values({ userId: res.user.id }).onConflictDoNothing();
    await audit({ actorId: res.user.id, action: "auth.sign_up", targetType: "user", targetId: res.user.id, metadata: { role: "student" } });
  } catch (e) {
    return mapAuthError(e);
  }
  redirect("/onboarding");
}

const professorSchema = z.object({
  name,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("emailInvalid")
    .refine(
      (v) => env.PROFESSOR_EMAIL_DOMAINS.split(",").map((d) => d.trim().toLowerCase()).some((d) => v.endsWith(`@${d}`)),
      "emailDomain",
    ),
  password,
  title: z.string().trim().max(80).optional(),
  department: z.string().trim().max(120).optional(),
  acceptTerms: z.literal("on", { message: "acceptTerms" }),
});

export async function signUpProfessorAction(_: ActionState, form: FormData): Promise<ActionState> {
  if (!(await rateLimit(`signup:${await clientIp()}`, 5, 600))) return { error: "rateLimited" };
  const parsed = professorSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  try {
    const res = await auth.api.signUpEmail({
      body: { name: d.name, email: d.email, password: d.password },
      headers: await headers(),
    });
    // Role is assigned here on the server; professors start UNVERIFIED (pending admin approval).
    await db.update(schema.user).set({ role: "professor", locale: await currentLocale() }).where(eq(schema.user.id, res.user.id));
    const uni = await db.query.universities.findFirst();
    await db.insert(schema.professorProfiles).values({
      userId: res.user.id,
      title: d.title || null,
      department: d.department || null,
      universityId: uni?.id ?? null,
      verificationStatus: "pending",
    });
    await audit({ actorId: res.user.id, action: "auth.sign_up", targetType: "user", targetId: res.user.id, metadata: { role: "professor" } });
  } catch (e) {
    return mapAuthError(e);
  }
  redirect("/onboarding");
}

const signInSchema = z.object({
  identifier: z.string().trim().min(1, "required").max(200),
  password: z.string().min(1, "required").max(128),
});

export async function signInAction(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { identifier, password: pw } = parsed.data;
  const ip = await clientIp();
  if (!(await rateLimit(`signin:${ip}`, 20, 300)) || !(await rateLimit(`signin:${identifier.toLowerCase()}`, 8, 300))) {
    return { error: "rateLimited" };
  }
  let userId: string;
  try {
    const isEmail = identifier.includes("@");
    const res = isEmail
      ? await auth.api.signInEmail({ body: { email: identifier.toLowerCase(), password: pw }, headers: await headers() })
      : await auth.api.signInUsername({ body: { username: identifier, password: pw }, headers: await headers() });
    if (!res) return { error: "invalidCredentials" };
    userId = res.user.id;
  } catch (e) {
    return mapAuthError(e);
  }
  const u = await db.query.user.findFirst({ where: eq(schema.user.id, userId) });
  if (!u) return { error: "generic" };
  if (u.locale) {
    (await cookies()).set(LOCALE_COOKIE, u.locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
  if (u.status === "suspended") {
    await auth.api.signOut({ headers: await headers() });
    return { error: "suspended" };
  }
  redirect(u.onboardingCompleted ? homePathFor(u.role as Role) : "/onboarding");
}

export async function signOutAction() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/sign-in");
}

const resetRequestSchema = z.object({ email: z.string().trim().toLowerCase().email("emailInvalid") });

export async function requestPasswordResetAction(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = resetRequestSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  if (!(await rateLimit(`reset:${await clientIp()}`, 5, 900))) return { error: "rateLimited" };
  try {
    await auth.api.requestPasswordReset({
      body: { email: parsed.data.email, redirectTo: `${env.APP_URL}/reset-password` },
      headers: await headers(),
    });
  } catch {
    // Same response whether or not the email exists (prevents account enumeration).
  }
  return { ok: true };
}

const resetSchema = z.object({ token: z.string().min(10), password });

export async function resetPasswordAction(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = resetSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  try {
    await auth.api.resetPassword({ body: { newPassword: parsed.data.password, token: parsed.data.token }, headers: await headers() });
  } catch {
    return { error: "resetInvalid" };
  }
  return { ok: true };
}
