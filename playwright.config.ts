import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against a PRODUCTION build on port 3100 using the
 * separate `unyde_test` database (reseeded in global setup), so they never
 * touch development data. AI runs in demo mode; no email is sent.
 */
const PORT = 3100;
const TEST_DB = process.env.TEST_DATABASE_URL ?? "postgres://unyde:unyde_dev@localhost:5432/unyde_test";

export const testEnv = {
  DATABASE_URL: TEST_DB,
  APP_URL: `http://localhost:${PORT}`,
  ANTHROPIC_API_KEY: "",
  SMTP_URL: "",
  STORAGE_DIR: "./.test-storage",
  UNYDE_DISABLE_AUTH_RATE_LIMIT: "1",
  PROFESSOR_EMAIL_DOMAINS: "unyde.local",
  SEED_DEMO_ACCOUNTS: "true",
  ADMIN_EMAIL: "admin@unyde.local",
  ADMIN_PASSWORD: "Admin-Test-Pass-2026",
};

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /responsive/ },
    { name: "responsive", use: { ...devices["Desktop Chrome"] }, testMatch: /responsive/ },
  ],
  webServer: {
    command: `npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 600_000,
    reuseExistingServer: !process.env.CI,
    env: { ...(process.env as Record<string, string>), ...testEnv, NODE_ENV: "production" },
  },
});
