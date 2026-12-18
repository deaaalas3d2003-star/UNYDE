"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { LOCALE_COOKIE, isLocale } from "@/i18n/config";
import { getCurrentUser } from "@/lib/session";

export async function setLocaleAction(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const user = await getCurrentUser();
  if (user) await db.update(schema.user).set({ locale }).where(eq(schema.user.id, user.id));
  revalidatePath("/", "layout");
}

export async function setThemeAction(theme: string) {
  if (!["light", "dark", "system"].includes(theme)) return;
  const user = await getCurrentUser();
  if (!user) return;
  await db
    .update(schema.studentProfiles)
    .set({ theme: theme as "light" | "dark" | "system" })
    .where(eq(schema.studentProfiles.userId, user.id));
}
