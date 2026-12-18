import "server-only";
import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";

/**
 * Fixed-window rate limiter stored in Postgres (works across instances).
 * Returns true when the request is allowed.
 */
export async function rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  if (process.env.UNYDE_DISABLE_AUTH_RATE_LIMIT === "1") return true;
  const now = Math.floor(Date.now() / 1000);
  const rows = await db.execute<{ count: number }>(sql`
    INSERT INTO rate_limit (id, key, count, last_request)
    VALUES (${crypto.randomUUID()}, ${`app:${key}`}, 1, ${now})
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limit.last_request <= ${now - windowSeconds} THEN 1 ELSE rate_limit.count + 1 END,
      last_request = CASE WHEN rate_limit.last_request <= ${now - windowSeconds} THEN ${now} ELSE rate_limit.last_request END
    RETURNING count
  `);
  return Number(rows[0]?.count ?? 1) <= max;
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
