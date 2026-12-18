import { expect, test } from "@playwright/test";
import { courseIdByCode, expectNoConsoleErrors, openFirstMaterial, setLocale, tr, type Locale } from "./helpers";

/**
 * Required student journeys 1–13 and 17, run independently in Arabic and English.
 * Each language registers its own new student.
 */
for (const locale of ["en", "ar"] as Locale[]) {
  test.describe.serial(`student journeys (${locale})`, () => {
    const studentId = locale === "en" ? "2026901" : "2026902";
    const password = "E2e-Student-Pass-1";
    const noteTitle = `E2E notes ${locale}`;
    let courseId = "";
    const L = (k: string, p?: Record<string, string | number>) => tr(locale, k, p);

    test.use({ locale: locale === "ar" ? "ar-JO" : "en-US" });

    test("1. student registration", async ({ page }) => {
      await setLocale(page, locale);
      await page.goto("/sign-up");
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      await page.locator("#name").fill(`E2E Student ${locale}`);
      await page.locator("#studentId").fill(studentId);
      await page.locator("#email").fill(`e2e.${locale}@student.unyde.local`);
      await page.locator("#password").fill(password);
      await page.locator('input[name="acceptTerms"]').check();
      await page.getByRole("button", { name: L("auth.signUp.submit") }).click();
      await page.waitForURL("**/onboarding");
    });

    test("2. student onboarding", async ({ page }) => {
      await signInAs(page);
      await page.goto("/onboarding");
      await page.getByRole("radio", { name: tr(locale, `common.language.${locale}`) }).click();
      await page.getByRole("button", { name: L("common.actions.continue") }).click();
      await page.locator("#university").selectOption({ index: 1 });
      await page.locator("#faculty").selectOption({ index: 1 });
      await page.locator("#specialization").selectOption({ label: locale === "ar" ? "إدارة الأعمال" : "Business Administration" });
      await page.getByRole("button", { name: L("common.actions.continue") }).click();
      await page.locator("#year").selectOption("1");
      await page.getByRole("button", { name: L("common.actions.continue") }).click();
      await page.getByRole("button", { name: L("onboarding.courses.none") }).click();
      await page.getByRole("button", { name: L("common.actions.continue") }).click();
      await page.getByRole("button", { name: L("onboarding.review.finish") }).click();
      await page.waitForURL("**/home");
    });

    test("3. language switching", async ({ page }) => {
      await signInAs(page);
      await page.goto("/home");
      const other: Locale = locale === "ar" ? "en" : "ar";
      await page.getByRole("button", { name: L("common.nav.profile") }).click();
      await page.getByRole("menuitem", { name: tr(locale, `common.language.${other}`) }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", other);
      await expect(page.locator("html")).toHaveAttribute("dir", other === "ar" ? "rtl" : "ltr");
      await page.getByRole("button", { name: tr(other, "common.nav.profile") }).click();
      await page.getByRole("menuitem", { name: tr(other, `common.language.${locale}`) }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
    });

    test("4–6. degree plan, completing a course, unlocking a dependent course", async ({ page }) => {
      await signInAs(page);
      await expectNoConsoleErrors(page, async () => {
        await page.goto("/plan");
        await expect(page.getByRole("heading", { name: L("student.plan.title") })).toBeVisible();
        const ba201 = page.getByRole("button", { name: new RegExp(`^DEMO-BA201 .*${L("student.state.locked")}`) });
        await expect(ba201).toBeVisible();

        await page.getByRole("button", { name: /^DEMO-F101 / }).first().click();
        await page.getByRole("dialog").getByRole("button", { name: L("student.plan.markCompleted") }).click();
        await expect(page.getByText(L("student.plan.updated"))).toBeVisible();
        await page.keyboard.press("Escape");

        await expect(page.getByRole("button", { name: new RegExp(`^DEMO-F101 .*${L("student.state.completed")}`) })).toBeVisible();
        await expect(page.getByRole("button", { name: new RegExp(`^DEMO-BA201 .*${L("student.state.available")}`) })).toBeVisible();
        // BA301 still needs F104 → stays locked
        await expect(page.getByRole("button", { name: new RegExp(`^DEMO-BA301 .*${L("student.state.locked")}`) })).toBeVisible();
      });
    });

    test("7–8. opening a course and viewing approved materials", async ({ page }) => {
      await signInAs(page);
      courseId = await courseIdByCode(page, "DEMO-F101");
      await page.goto(`/courses/${courseId}`);
      await expect(page.getByText("DEMO-F101").first()).toBeVisible();
      await openFirstMaterial(page, courseId);
      await expect(page.getByText(/efficien|Management/i).first()).toBeVisible();
    });

    test("9–11. asking the AI, source citations and the no-source response", async ({ page }) => {
      await signInAs(page);
      await page.goto(`/courses/${courseId}/chat`);
      await expect(page.getByText(L("ai.demo.banner"))).toBeVisible(); // honest demo label
      const input = page.locator("#chat-input");
      await input.fill(locale === "ar" ? "ما الفرق بين الكفاءة والفعالية؟" : "What is the difference between efficiency and effectiveness?");
      await page.getByRole("button", { name: L("ai.send") }).click();
      // Demo mode: real retrieval shows the matching passages, each linking to its exact location.
      await expect(page.getByText(L("ai.demo.notice")).first()).toBeVisible();
      const source = page.locator(`a[href^="/courses/${courseId}/materials/"]`).filter({ hasText: /\[1\]/ }).first();
      await expect(source).toBeVisible();
      expect(await source.getAttribute("href")).toMatch(new RegExp(`/courses/${courseId}/materials/[0-9a-f-]{36}\\?loc=\\d+`));
      await source.click();
      await expect(page).toHaveURL(/loc=\d+/);
      await page.goBack();

      await input.fill(locale === "ar" ? "ما هي عاصمة فرنسا؟" : "What is the capital of France?");
      await page.getByRole("button", { name: L("ai.send") }).click();
      await expect(page.getByText(L("ai.notFound.title")).last()).toBeVisible();
    });

    test("12. practicing a question", async ({ page }) => {
      await signInAs(page);
      await page.goto(`/courses/${courseId}/practice`);
      await page.getByRole("radio").first().check();
      await page.getByRole("button", { name: L("practice.check") }).click();
      await expect(page.getByText(new RegExp(`${L("practice.correct")}|${L("practice.incorrect")}`)).first()).toBeVisible();
      await expect(page.getByText(L("practice.explanation"), { exact: true })).toBeVisible();
    });

    test("13. uploading student notes", async ({ page }) => {
      await signInAs(page);
      await page.goto(`/courses/${courseId}/materials/upload`);
      await page.locator('input[type="file"]').setInputFiles({
        name: "my-notes.txt",
        mimeType: "text/plain",
        buffer: Buffer.from(`${noteTitle}\nPlanning sets goals. Organizing arranges work. ملاحظات الطالب.`),
      });
      await page.locator("#title").fill(noteTitle);
      await page.locator('input[name="rights"]').check();
      await page.getByRole("button", { name: L("course.upload.submit") }).click();
      await page.waitForURL((u) => !u.pathname.endsWith("/upload"), { timeout: 30_000 });
      await page.goto("/my-uploads");
      const row = page.getByText(noteTitle).first();
      await expect(row).toBeVisible();
      await expect(page.getByText(tr(locale, "common.status.pending")).first()).toBeVisible();
    });

    test("17. reporting inappropriate content", async ({ page }) => {
      await signInAs(page);
      await openFirstMaterial(page, courseId, [noteTitle]);
      await page.getByRole("button", { name: L("course.viewer.report") }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("combobox").selectOption("inappropriate");
      await dialog.getByRole("textbox").fill("E2E report: please review this file.");
      await dialog.getByRole("button", { name: L("course.report.submit") }).click();
      await expect(page.getByText(L("course.report.sent"))).toBeVisible();
    });

    async function signInAs(page: import("@playwright/test").Page) {
      await page.context().clearCookies();
      await setLocale(page, locale);
      await page.goto("/sign-in");
      await page.locator("#identifier").fill(studentId);
      await page.locator("#password").fill(password);
      await page.getByRole("button", { name: L("auth.signIn.submit") }).click();
      await page.waitForURL((u) => !u.pathname.startsWith("/sign-in"));
    }
  });
}
