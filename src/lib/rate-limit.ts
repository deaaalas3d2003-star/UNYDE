import "server-only";
import { env } from "@/lib/env";
import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";

/**
 * Fixed-window rate limiter stored in Postgres (works across instances).
 * Returns true when the request is allowed.
 */
/**
 * Test-only switch for end-to-end runs that sign in many times. It is honored
 * ONLY when the app is connected to a test database (name ending in "_test"),
 * so setting it by mistake on a real deployment has no effect.
 */
export function rateLimitDisabledForTests() {
  if (process.env.UNYDE_DISABLE_AUTH_RATE_LIMIT !== "1") return false;
  try {
    return new URL(process.env.DATABASE_URL ?? "").pathname.replace(/^\//, "").endsWith("_test");
  } catch {
    return false;
  }
}

export async function rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  if (rateLimitDisabledForTests()) return true;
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

/**
 * The client address as seen by our own reverse proxies. Each trusted proxy
 * APPENDS the address it saw to X-Forwarded-For, so with N trusted proxies the
 * real client is the N-th entry from the right. Entries further left were
 * supplied by the client and can be forged, so they are never used.
 */
export function clientIpFrom(xff: string | null, realIp: string | null, trustedHops: number) {
  const entries = (xff ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (trustedHops > 0 && entries.length >= trustedHops) return entries[entries.length - trustedHops];
  return realIp?.trim() || "unknown";
}

export async function clientIp() {
  const h = await headers();
  return clientIpFrom(h.get("x-forwarded-for"), h.get("x-real-ip"), env.TRUSTED_PROXY_HOPS);
}
