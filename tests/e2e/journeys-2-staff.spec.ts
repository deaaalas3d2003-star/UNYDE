import { expect, test, type Page } from "@playwright/test";
import { ADMIN, courseIdByCode, signIn, STUDENT, tr, type Locale } from "./helpers";

/**
 * Required journeys 14–16 plus the admin side of 13 and 17:
 * a professor registers → admin verifies → professor claims a course →
 * admin approves the claim; admin approves a student upload; admin sees reports.
 * Runs after the student journeys (file order), which created an upload and a report.
 */
const L = (k: string, p?: Record<string, string | number>) => tr("en", k, p);
const PROF = { name: "Dr. E2E Professor", id: "prof.e2e@unyde.local", password: "E2e-Prof-Pass-1" };

/** Labels in the page's current language (a user's saved language wins over the cookie at sign-in). */
async function P(page: Page) {
  const lang = ((await page.locator("html").getAttribute("lang")) ?? "en") as Locale;
  return (k: string, p?: Record<string, string | number>) => tr(lang, k, p);
}

async function decide(page: Page, rowText: string | RegExp, decision: "approve" | "verify" | "resolve") {
  const T = await P(page);
  const row = page.locator("li").filter({ hasText: rowText }).first();
  await row.getByRole("button", { name: T(`admin.decision.${decision}`), exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: T("admin.decision.confirm") }).click();
  await expect(page.getByText(T("admin.decision.done")).first()).toBeVisible();
}

test.describe.serial("professor and administrator journeys", () => {
  test("professor registration (pending verification)", async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/sign-up");
    await page.getByRole("radio", { name: new RegExp(L("auth.signUp.professor")) }).click();
    await page.locator("#name").fill(PROF.name);
    await page.locator("#email").fill(PROF.id);
    await page.locator("#password").fill(PROF.password);
    await page.locator('input[name="acceptTerms"]').check();
    await page.getByRole("button", { name: L("auth.signUp.submit") }).click();
    await page.waitForURL("**/onboarding");
    await expect(page.getByRole("heading", { name: L("onboarding.professor.title") })).toBeVisible();
    await page.getByRole("button", { name: L("onboarding.professor.continue") }).click();
    await page.waitForURL("**/professor");
    await expect(page.getByText(L("professor.verification.pending"))).toBeVisible();
  });

  test("a student cannot open the admin area", async ({ page }) => {
    await signIn(page, STUDENT, "en");
    const res = await page.goto("/admin");
    const T = await P(page);
    expect(page.url().includes("/admin") && res?.status() === 200 && (await page.getByText(T("admin.overview.title")).count()) > 0).toBe(false);
  });

  test("15. administrator approving a professor", async ({ page }) => {
    await signIn(page, ADMIN, "en");
    await page.goto("/admin/professors");
    await decide(page, PROF.name, "verify");
  });

  test("14. professor claiming a course", async ({ page }) => {
    await signIn(page, PROF, "en");
    await page.goto("/professor/claims");
    const value = await page.locator("#courseId option", { hasText: "DEMO-BA201" }).first().getAttribute("value");
    await page.locator("#courseId").selectOption(value!);
    await page.locator("#evidence").fill("I teach DEMO-BA201 this semester (E2E test).");
    const T = await P(page);
    await page.getByRole("button", { name: T("professor.claims.submit") }).click();
    await expect(page.getByText(T("common.status.pending")).first()).toBeVisible();
  });

  test("administrator approving the claim gives the professor the course", async ({ page }) => {
    await signIn(page, ADMIN, "en");
    await page.goto("/admin/claims");
    await decide(page, PROF.name, "approve");
    await signIn(page, PROF, "en");
    await page.goto("/professor");
    await expect(page.getByText("DEMO-BA201").first()).toBeVisible();
  });

  test("16. administrator approving a file makes it visible to other students", async ({ page }) => {
    await signIn(page, STUDENT, "en");
    const courseId = await courseIdByCode(page, "DEMO-F101");
    await page.goto(`/courses/${courseId}/materials`);
    await expect(page.getByText("E2E notes en")).toHaveCount(0); // pending → hidden from others

    await signIn(page, ADMIN, "en");
    await page.goto("/admin/moderation");
    await decide(page, "E2E notes en", "approve");

    await signIn(page, STUDENT, "en");
    await page.goto(`/courses/${courseId}/materials`);
    await expect(page.getByText("E2E notes en").first()).toBeVisible();
  });

  test("17. administrator receives and resolves the report", async ({ page }) => {
    await signIn(page, ADMIN, "en");
    await page.goto("/admin/reports");
    const row = page.locator("li").filter({ hasText: "E2E report" }).first();
    await expect(row).toBeVisible();
    await decide(page, "E2E report", "resolve");
  });
});
