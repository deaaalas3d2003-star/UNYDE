import { expect, test } from "@playwright/test";
import { ADMIN, courseIdByCode, openFirstMaterial, signIn, STUDENT } from "./helpers";

/** Security checks through the real HTTP surface. */
test.describe("security", () => {
  test("signed-out users are sent to sign-in", async ({ page }) => {
    await page.context().clearCookies();
    for (const p of ["/home", "/plan", "/admin", "/professor", "/my-uploads"]) {
      await page.goto(p);
      await expect(page, p).toHaveURL(/\/sign-in/);
    }
  });

  test("APIs reject anonymous requests", async ({ request }) => {
    const chat = await request.post("/api/courses/00000000-0000-0000-0000-000000000000/chat", { data: { question: "hi" } });
    expect([401, 403, 404]).toContain(chat.status());
    const file = await request.get("/api/files/material/00000000-0000-0000-0000-000000000000?exp=9999999999&sig=x");
    expect([401, 403, 404]).toContain(file.status());
  });

  test("a signed file link cannot be reused by another user", async ({ page, browser }) => {
    await signIn(page, STUDENT, "en");
    const courseId = await courseIdByCode(page, "DEMO-F101");
    await openFirstMaterial(page, courseId);
    const href = await page.locator('a[href^="/api/files/material/"]').first().getAttribute("href");
    expect(href).toBeTruthy();
    expect((await page.request.get(href!)).status()).toBe(200);

    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await signIn(otherPage, ADMIN, "en"); // even an admin can't reuse someone else's signed link
    expect((await otherPage.request.get(href!)).status()).toBe(403);
    const tampered = href!.replace(/sig=[^&]+/, "sig=AAAA");
    expect((await page.request.get(tampered)).status()).toBe(403);
    await other.close();
  });

  test("a student cannot chat in a course outside their plan", async ({ page }) => {
    await signIn(page, ADMIN, "en");
    await page.goto("/admin/academic");
    const hmHref = await page.locator("a", { hasText: "DEMO-HM202" }).first().getAttribute("href");
    const hmId = hmHref!.match(/[0-9a-f-]{36}/)![0];
    await signIn(page, STUDENT, "en");
    const res = await page.request.post(`/api/courses/${hmId}/chat`, { data: { question: "What is RevPAR?", mode: "grounded" } });
    expect([403, 404]).toContain(res.status());
    const pageRes = await page.goto(`/courses/${hmId}`);
    expect(pageRes?.status()).toBe(404);
  });

  test("security headers are set", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"] ?? h["content-security-policy"]).toBeTruthy();
    expect(h["referrer-policy"]).toBeTruthy();
  });
});
