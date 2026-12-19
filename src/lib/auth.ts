import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor, username } from "better-auth/plugins";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { db, schema } from "@/db";
import { env } from "@/lib/env";
import { bilingualEmail, sendEmail } from "@/lib/email";
import { rateLimitDisabledForTests } from "@/lib/rate-limit";

export const studentIdRegex = new RegExp(env.STUDENT_ID_PATTERN);

export const auth = betterAuth({
  appName: "UNYDE",
  baseURL: env.APP_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      rateLimit: schema.rateLimit,
      twoFactor: schema.twoFactor,
    },
  }),
  user: {
    additionalFields: {
      // input:false → can never be set from the browser. Roles change only via
      // server code (sign-up flows, admin actions).
      role: { type: "string", input: false, defaultValue: "student" },
      locale: { type: "string", input: false, required: false },
      status: { type: "string", input: false, defaultValue: "active" },
      onboardingCompleted: { type: "boolean", input: false, defaultValue: false },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "UNYDE — إعادة تعيين كلمة المرور / Reset your password",
        text: bilingualEmail(
          `لإعادة تعيين كلمة المرور افتح الرابط التالي (صالح لمدة ساعة):\n${url}\nإن لم تطلب ذلك فتجاهل هذه الرسالة.`,
          `Open this link to reset your password (valid for 1 hour):\n${url}\nIf you didn't request this, ignore this email.`,
        ),
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "UNYDE — تأكيد البريد الإلكتروني / Verify your email",
        text: bilingualEmail(
          `أهلاً ${user.name}، لتأكيد بريدك الإلكتروني افتح الرابط:\n${url}`,
          `Hi ${user.name}, confirm your email address by opening:\n${url}`,
        ),
      });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 14,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    enabled: !rateLimitDisabledForTests(),
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/username": { window: 60, max: 10 },
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 300, max: 5 },
    },
  },
  hooks: {
    // The student ID (username) is fixed after sign-up; only admins can change it.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/update-user" && ctx.body && ("username" in ctx.body || "displayUsername" in ctx.body || "email" in ctx.body)) {
        throw new APIError("BAD_REQUEST", { message: "Field cannot be changed" });
      }
    }),
  },
  advanced: {
    database: { generateId: () => crypto.randomUUID() },
    useSecureCookies: env.APP_URL.startsWith("https://"),
  },
  plugins: [
    username({
      minUsernameLength: 4,
      maxUsernameLength: 20,
      // Usernames are university student IDs.
      usernameValidator: (value) => studentIdRegex.test(value),
    }),
    // Optional authenticator-app (TOTP) sign-in step, with backup codes.
    // Strongly recommended for administrators (the admin dashboard reminds them).
    twoFactor({
      issuer: "UNYDE",
      accountLockout: { enabled: true, maxFailedAttempts: 5, durationSeconds: 15 * 60 },
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
