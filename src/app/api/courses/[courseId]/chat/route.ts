import type { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { canAccessCourse } from "@/lib/academic/queries";
import { assertQuota, QuotaExceededError, runChatTurn, type ChatEvent } from "@/lib/ai/chat";
import { features } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";

const MAX_QUESTION = 2000;

const body = z.object({
  threadId: z.uuid().nullable(),
  question: z.string().trim().min(1).max(MAX_QUESTION),
  mode: z.enum(["grounded", "general"]),
  language: z.enum(["auto", "ar", "en"]),
});

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

/**
 * Streams one chat turn as NDJSON (one ChatEvent per line).
 * Identity and role come from the server session only; the course must be
 * one the user may open; quota and a per-minute limit are enforced here.
 */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/courses/[courseId]/chat">) {
  const { courseId } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return json(401, { error: "unauthenticated" });
  if (user.status !== "active") return json(403, { error: "suspended" });
  if (!z.uuid().safeParse(courseId).success || !(await canAccessCourse(user, courseId))) return json(404, { error: "not_found" });

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json(400, { error: "invalid" });
  const input = parsed.data;
  // General mode needs a live model; refuse before spending quota.
  if (input.mode === "general" && !features.liveAI) return json(409, { error: "general_unavailable" });
  if (!(await rateLimit(`chat:${user.id}`, 8, 60))) return json(429, { error: "rate_limited" });
  try {
    await assertQuota(user.id);
  } catch (err) {
    if (err instanceof QuotaExceededError) return json(429, { error: "quota", limit: err.limit });
    throw err;
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (e: ChatEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      try {
        await runChatTurn({
          userId: user.id,
          courseId,
          threadId: input.threadId,
          question: input.question,
          mode: input.mode,
          languagePref: input.language,
          emit,
        });
      } catch (err) {
        if (err instanceof QuotaExceededError) controller.enqueue(encoder.encode(JSON.stringify({ type: "error", error: "quota", limit: err.limit }) + "\n"));
        else {
          console.error("chat turn failed", err);
          controller.enqueue(encoder.encode(JSON.stringify({ type: "error", error: "server" }) + "\n"));
        }
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
