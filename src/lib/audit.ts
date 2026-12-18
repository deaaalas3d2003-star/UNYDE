import "server-only";
import { db, schema } from "@/db";

/**
 * Records security-relevant actions. Never put secrets, passwords, file
 * contents or private chat text into metadata.
 */
export async function audit(entry: {
  actorId: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
}) {
  await db.insert(schema.auditLogs).values({
    actorId: entry.actorId,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    metadata: entry.metadata ?? {},
  });
}

export async function recordModeration(entry: {
  actorId: string;
  targetType: string;
  targetId: string;
  action: string;
  note?: string | null;
}) {
  await db.insert(schema.moderationActions).values({ ...entry, note: entry.note ?? null });
  await audit({
    actorId: entry.actorId,
    action: `moderation.${entry.targetType}.${entry.action}`,
    targetType: entry.targetType,
    targetId: entry.targetId,
  });
}
