import { expect, test, type Page } from "@playwright/test";
import { PROFESSOR, setLocale, tr, type Locale } from "./helpers";
import { totp } from "./totp";

/** Two-step verification: set up with an authenticator, sign in with a code and a backup code, then turn off. */
async function T(page: Page) {
  const lang = ((await page.locator("html").getAttribute("lang")) ?? "en") as Locale;
  return (k: string) => tr(lang, k);
}

async function passwordStep(page: Page) {
  await page.context().clearCookies();
  await setLocale(page, "en");
  await page.goto("/sign-in");
  await page.locator("#identifier").fill(PROFESSOR.id);
  await page.locator("#password").fill(PROFESSOR.password);
  await page.getByRole("button", { name: tr("en", "auth.signIn.submit") }).click();
}

test.describe.serial("two-step verification", () => {
  let secret = "";
  let backupCodes: string[] = [];

  test("set up with an authenticator app", async ({ page }) => {
    await passwordStep(page);
    await page.waitForURL("**/professor");
    await page.goto("/settings");
    const L = await T(page);
    await page.locator("#tf-password").fill(PROFESSOR.password);
    await page.getByRole("button", { name: L("settings.twoFactor.start") }).click();
    await expect(page.getByRole("img", { name: L("settings.twoFactor.qrAlt") })).toBeVisible();
    secret = (await page.locator("code").first().innerText()).trim();
    backupCodes = await page.locator("ul[dir=ltr] li").allInnerTexts();
    expect(secret).toMatch(/^[A-Z2-7]+=*$/);
    expect(backupCodes.length).toBeGreaterThanOrEqual(5);

    await page.locator("#tf-code").fill("000000");
    await page.getByRole("button", { name: L("settings.twoFactor.confirm") }).click();
    await expect(page.getByText(L("auth.errors.codeInvalid"))).toBeVisible();

    await page.locator("#tf-code").fill(totp(secret));
    await page.getByRole("button", { name: L("settings.twoFactor.confirm") }).click();
    await expect(page.getByText(L("settings.twoFactor.on"))).toBeVisible();
  });

  test("password alone no longer signs in", async ({ page }) => {
    await passwordStep(page);
    await page.waitForURL("**/two-factor");
    const res = await page.goto("/professor");
    await expect(page).toHaveURL(/sign-in/);
    expect(res?.ok()).toBeTruthy();
  });

  test("a wrong code is rejected; the right code signs in", async ({ page }) => {
    await passwordStep(page);
    await page.waitForURL("**/two-factor");
    const L = await T(page);
    await page.locator("#code").fill("123456");
    await page.getByRole("button", { name: L("auth.twoFactor.submit") }).click();
    await expect(page.getByText(L("auth.errors.codeInvalid"))).toBeVisible();
    await page.locator("#code").fill(totp(secret));
    await page.getByRole("button", { name: L("auth.twoFactor.submit") }).click();
    await page.waitForURL("**/professor");
  });

  test("a backup code works once", async ({ page }) => {
    await passwordStep(page);
    await page.waitForURL("**/two-factor");
    const L = await T(page);
    await page.getByRole("button", { name: L("auth.twoFactor.useBackup") }).click();
    await page.locator("#code").fill(backupCodes[0]);
    await page.getByRole("button", { name: L("auth.twoFactor.submit") }).click();
    await page.waitForURL("**/professor");

    await passwordStep(page);
    await page.waitForURL("**/two-factor");
    await page.getByRole("button", { name: L("auth.twoFactor.useBackup") }).click();
    await page.locator("#code").fill(backupCodes[0]);
    await page.getByRole("button", { name: L("auth.twoFactor.submit") }).click();
    await expect(page.getByText(L("auth.errors.codeInvalid"))).toBeVisible();
  });

  test("turning it off restores password-only sign-in", async ({ page }) => {
    await passwordStep(page);
    await page.waitForURL("**/two-factor");
    await page.locator("#code").fill(totp(secret));
    const L0 = await T(page);
    await page.getByRole("button", { name: L0("auth.twoFactor.submit") }).click();
    await page.waitForURL("**/professor");
    await page.goto("/settings");
    const L = await T(page);
    await page.locator("#tf-disable-password").fill(PROFESSOR.password);
    await page.getByRole("button", { name: L("settings.twoFactor.disable") }).click();
    await expect(page.getByText(L("settings.twoFactor.disabled"))).toBeVisible();
    await passwordStep(page);
    await page.waitForURL("**/professor");
  });

  test("the page CSP is set with a per-request nonce", async ({ request }) => {
    const a = (await request.get("/sign-in")).headers()["content-security-policy"];
    const b = (await request.get("/sign-in")).headers()["content-security-policy"];
    expect(a).toContain("script-src 'self' 'nonce-");
    expect(a).not.toContain("unsafe-eval");
    expect(a).not.toBe(b);
  });
});
