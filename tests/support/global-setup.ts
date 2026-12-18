import { execSync } from "node:child_process";

/**
 * Integration tests need a freshly seeded test database. Unit-only runs
 * (`npm run test:unit`) skip this by setting UNIT_ONLY=1.
 */
export default function setup() {
  if (process.env.UNIT_ONLY === "1") return;
  const url = process.env.TEST_DATABASE_URL ?? "postgres://unyde:unyde_dev@localhost:5432/unyde_test";
  if (!/unyde_test|_test\b/.test(url)) throw new Error(`Refusing to reset a non-test database: ${url}`);
  const env = {
    ...process.env,
    DATABASE_URL: url,
    ANTHROPIC_API_KEY: "",
    SMTP_URL: "",
    SEED_DEMO_ACCOUNTS: "true",
    ADMIN_EMAIL: "admin@unyde.local",
    ADMIN_PASSWORD: "Admin-Test-Pass-2026",
  };
  execSync("npx tsx scripts/reset.ts && npx tsx scripts/migrate.ts && npx tsx --conditions=react-server scripts/seed.ts", {
    env,
    stdio: "inherit",
  });
}
