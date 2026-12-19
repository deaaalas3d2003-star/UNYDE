import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export type Role = "student" | "professor" | "admin";
export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  username: string | null;
  role: Role;
  locale: "ar" | "en" | null;
  status: "active" | "suspended";
  onboardingCompleted: boolean;
  twoFactorEnabled: boolean;
};

export class AuthError extends Error {
  constructor(public code: "unauthenticated" | "forbidden" | "suspended") {
    super(code);
  }
}

/**
 * Reads the session from the database on every request (no cookie cache), so
 * role changes and suspensions take effect immediately. Role always comes from
 * the database — never from anything the browser sends.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const result = await auth.api.getSession({ headers: await headers() });
  if (!result) return null;
  const u = result.user as unknown as CurrentUser & { username?: string | null };
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    emailVerified: u.emailVerified,
    username: u.username ?? null,
    role: u.role,
    locale: u.locale ?? null,
    status: u.status,
    onboardingCompleted: u.onboardingCompleted,
    twoFactorEnabled: Boolean((u as { twoFactorEnabled?: boolean | null }).twoFactorEnabled),
  };
});

/** For pages: redirects when not signed in / not allowed. */
export async function requireUser(opts: { roles?: Role[]; allowIncompleteOnboarding?: boolean } = {}) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.status === "suspended") redirect("/suspended");
  if (!opts.allowIncompleteOnboarding && !user.onboardingCompleted) redirect("/onboarding");
  if (opts.roles && !opts.roles.includes(user.role)) redirect(homePathFor(user.role));
  return user;
}

/** For server actions / route handlers: throws instead of redirecting. */
export async function assertUser(roles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("unauthenticated");
  if (user.status === "suspended") throw new AuthError("suspended");
  if (roles && !roles.includes(user.role)) throw new AuthError("forbidden");
  return user;
}

export function homePathFor(role: Role) {
  return role === "admin" ? "/admin" : role === "professor" ? "/professor" : "/home";
}
