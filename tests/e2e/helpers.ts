import { expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

export type Locale = "ar" | "en";
const cache = new Map<string, unknown>();

/** Looks up a UI string from the app's own translation files: tr("en", "auth.signIn.submit"). */
export function tr(locale: Locale, key: string, params: Record<string, string | number> = {}): string {
  const [ns, ...rest] = key.split(".");
  const file = path.resolve(__dirname, `../../locales/${locale}/${ns}.json`);
  if (!cache.has(file)) cache.set(file, JSON.parse(fs.readFileSync(file, "utf8")));
  let v: unknown = cache.get(file);
  for (const k of rest) v = (v as Record<string, unknown>)?.[k];
  if (typeof v !== "string") throw new Error(`missing translation ${locale}:${key}`);
  return v.replace(/\{(\w+)\}/g, (_, p) => String(params[p] ?? `{${p}}`));
}

export const ADMIN = { id: "admin@unyde.local", password: "Admin-Test-Pass-2026" };
export const STUDENT = { id: "2026001", password: "Demo-Student-2026" };
export const PROFESSOR = { id: "prof.demo@unyde.local", password: "Demo-Prof-2026" };

/** Sets the interface language before the first page load (cookie used by the app). */
export async function setLocale(page: Page, locale: Locale) {
  await page.context().addCookies([{ name: "UNYDE_LOCALE", value: locale, url: "http://localhost:3100" }]);
}

export async function signIn(page: Page, who: { id: string; password: string }, locale: Locale = "en") {
  await page.context().clearCookies();
  await setLocale(page, locale);
  await page.goto("/sign-in");
  await page.locator("#identifier").fill(who.id);
  await page.locator("#password").fill(who.password);
  await page.getByRole("button", { name: tr(locale, "auth.signIn.submit") }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/sign-in"), { timeout: 30_000 });
}

export async function expectNoConsoleErrors(page: Page, run: () => Promise<void>) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await run();
  expect(errors.filter((e) => !/Failed to load resource.*(404|401|403)/.test(e))).toEqual([]);
}

/** Opens a course page by its code through the degree plan, returning the course id. */
export async function courseIdByCode(page: Page, code: string) {
  await page.goto("/plan");
  const card = page.getByRole("button", { name: new RegExp(`^${code} `) }).first();
  await card.click();
  const link = page.getByRole("dialog").getByRole("link").last();
  const href = await link.getAttribute("href");
  await page.keyboard.press("Escape");
  const id = href?.match(/courses\/([0-9a-f-]{36})/)?.[1];
  if (!id) throw new Error(`course ${code} not found on plan`);
  return id;
}

/** Opens the first material (link with a material UUID) on a course's materials page, optionally skipping titles. */
export async function openFirstMaterial(page: Page, courseId: string, skip: string[] = []) {
  await page.goto(`/courses/${courseId}/materials`);
  const links = page.locator(`a[href^="/courses/${courseId}/materials/"]`);
  const n = await links.count();
  for (let i = 0; i < n; i++) {
    const a = links.nth(i);
    const href = (await a.getAttribute("href")) ?? "";
    const text = (await a.innerText()).trim();
    if (/\/materials\/[0-9a-f-]{36}$/.test(href) && !skip.some((s) => text.includes(s))) {
      await a.click();
      await page.waitForURL(/materials\/[0-9a-f-]{36}/);
      return;
    }
  }
  throw new Error("no material link found");
}
