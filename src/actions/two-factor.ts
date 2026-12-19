"use server";
import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import QRCode from "qrcode";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { assertUser } from "@/lib/session";

type SetupResult =
  | { ok: true; qrSvg: string; secret: string; backupCodes: string[] }
  | { ok: false; error: "wrongPassword" | "rateLimited" | "generic" };

/** Step 1: confirm the password, create a secret and return a QR code + backup codes. */
export async function startTwoFactorSetupAction(passwordInput: string): Promise<SetupResult> {
  const user = await assertUser();
  const password = z.string().min(1).max(128).safeParse(passwordInput);
  if (!password.success) return { ok: false, error: "wrongPassword" };
  if (!(await rateLimit(`2fa-setup:${user.id}`, 10, 3600))) return { ok: false, error: "rateLimited" };
  try {
    const res = await auth.api.enableTwoFactor({
      body: { password: password.data, issuer: "UNYDE", method: "totp" },
      headers: await headers(),
    });
    if (res.method !== "totp") return { ok: false, error: "generic" };
    const secret = new URL(res.totpURI).searchParams.get("secret") ?? "";
    const qrSvg = await QRCode.toString(res.totpURI, { type: "svg", margin: 1, width: 200 });
    return { ok: true, qrSvg, secret, backupCodes: res.backupCodes };
  } catch (e) {
    if (e instanceof APIError && String((e.body as { code?: string })?.code ?? "").includes("PASSWORD")) {
      return { ok: false, error: "wrongPassword" };
    }
    return { ok: false, error: "generic" };
  }
}

/** Step 2: the first code from the authenticator app turns two-factor sign-in on. */
export async function confirmTwoFactorAction(code: string): Promise<{ ok: boolean; error?: "codeInvalid" | "rateLimited" }> {
  const user = await assertUser();
  if (!(await rateLimit(`2fa-confirm:${user.id}`, 10, 900))) return { ok: false, error: "rateLimited" };
  try {
    await auth.api.verifyTOTP({ body: { code: code.replace(/\s+/g, "") }, headers: await headers() });
  } catch {
    return { ok: false, error: "codeInvalid" };
  }
  await audit({ actorId: user.id, action: "auth.two_factor_enabled", targetType: "user", targetId: user.id });
  revalidatePath("/settings");
  revalidatePath("/admin");
  return { ok: true };
}

export async function disableTwoFactorAction(passwordInput: string): Promise<{ ok: boolean; error?: "wrongPassword" | "rateLimited" }> {
  const user = await assertUser();
  if (!(await rateLimit(`2fa-setup:${user.id}`, 10, 3600))) return { ok: false, error: "rateLimited" };
  try {
    await auth.api.disableTwoFactor({ body: { password: passwordInput }, headers: await headers() });
  } catch {
    return { ok: false, error: "wrongPassword" };
  }
  await audit({ actorId: user.id, action: "auth.two_factor_disabled", targetType: "user", targetId: user.id });
  revalidatePath("/settings");
  revalidatePath("/admin");
  return { ok: true };
}
