/**
 * Test environment. Integration tests ALWAYS use the separate `unyde_test`
 * database (TEST_DATABASE_URL), never the development database.
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://unyde:unyde_dev@localhost:5432/unyde_test";
process.env.ANTHROPIC_API_KEY = ""; // never call a real model from tests
process.env.SMTP_URL = "";
process.env.BETTER_AUTH_SECRET ??= "test-secret-test-secret-test-secret";
process.env.FILE_SIGNING_SECRET ??= "test-file-secret-test-file-secret";
