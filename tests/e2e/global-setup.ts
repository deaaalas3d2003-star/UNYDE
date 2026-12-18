import { execSync } from "node:child_process";
import { testEnv } from "../../playwright.config";

export default function globalSetup() {
  if (!/_test\b|unyde_test/.test(testEnv.DATABASE_URL)) throw new Error("Refusing to reseed a non-test database");
  execSync("npx tsx scripts/reset.ts && npx tsx scripts/migrate.ts && npx tsx --conditions=react-server scripts/seed.ts", {
    env: { ...process.env, ...testEnv, NODE_ENV: "development" },
    stdio: "inherit",
  });
}
