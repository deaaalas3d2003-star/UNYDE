import { sql } from "drizzle-orm";
import { db } from "@/db";
import { features } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Liveness/readiness probe for load balancers and Docker. Reveals no secrets. */
export async function GET() {
  try {
    await db.execute(sql`SELECT 1`);
  } catch {
    return Response.json({ status: "error", database: "unreachable" }, { status: 503 });
  }
  return Response.json(
    {
      status: "ok",
      database: "ok",
      ai: features.liveAI ? "live" : "demo",
      email: features.smtp ? "smtp" : "outbox_only",
      push: features.push ? "on" : "off",
      malwareScan: features.malwareScan ? "on" : "off",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
