import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { env } from "@/lib/env";

export async function getDailyLimit(): Promise<number> {
  const row = await db.query.platformSettings.findFirst({ where: eq(schema.platformSettings.key, "ai_daily_limit") });
  const n = Number(row?.value);
  return Number.isFinite(n) && n > 0 ? n : env.AI_DAILY_LIMIT;
}

export async function setDailyLimit(n: number) {
  await db
    .insert(schema.platformSettings)
    .values({ key: "ai_daily_limit", value: n })
    .onConflictDoUpdate({ target: schema.platformSettings.key, set: { value: n } });
}
