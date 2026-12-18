import { expect, test } from "@playwright/test";
import { courseIdByCode, signIn, STUDENT, type Locale } from "./helpers";

/** Responsive checks: phone, tablet and desktop, in both languages. */
const viewports = [
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 820, height: 1180 },
  { name: "desktop", width: 1440, height: 900 },
];

for (const locale of ["ar", "en"] as Locale[]) {
  for (const vp of viewports) {
    test(`${vp.name} layout has no horizontal overflow (${locale})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.context().clearCookies();
      await page.context().addCookies([{ name: "UNYDE_LOCALE", value: locale, url: "http://localhost:3100" }]);
      await page.goto("/");
      await expectNoOverflow(page, "/");
      await signIn(page, STUDENT, locale);
      const courseId = await courseIdByCode(page, "DEMO-F101");
      for (const p of ["/home", "/plan", `/courses/${courseId}`, `/courses/${courseId}/materials`, `/courses/${courseId}/chat`, `/courses/${courseId}/practice`, "/settings"]) {
        await page.goto(p);
        await expectNoOverflow(page, p);
      }
      // Navigation must be reachable at every size.
      await page.goto("/home");
      const nav = page.getByRole("navigation").first();
      if (vp.width < 1024) {
        await expect(page.locator("nav").filter({ has: page.locator('a[href="/plan"]') }).first()).toBeAttached();
      } else {
        await expect(nav).toBeVisible();
      }
    });
  }
}

async function expectNoOverflow(page: import("@playwright/test").Page, label: string) {
  await page.waitForLoadState("networkidle");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${label} overflows by ${overflow}px`).toBeLessThanOrEqual(1);
}
