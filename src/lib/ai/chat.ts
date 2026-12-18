import "server-only";
import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Citation } from "@/db/schema";
import { estimateCostMicros, getLLM } from "./provider";
import {
  GENERAL_SYSTEM_PROMPT,
  GROUNDED_SYSTEM_PROMPT,
  buildGeneralUserMessage,
  buildGroundedUserMessage,
  chooseAnswerLanguage,
  isNotFound,
  resolveCitations,
  retrievalQuery,
  topicKeyFor,
  type AnswerLanguage,
} from "./grounding";
import { relevant, retrieve } from "@/lib/rag/retrieve";
import { actorHash } from "@/lib/storage";
import { getDailyLimit } from "@/lib/settings";
import { pickName } from "@/lib/utils";

export type ChatOutcome = "answered" | "not_found" | "general" | "demo" | "error";

export class QuotaExceededError extends Error {
  constructor(public limit: number) {
    super("quota_exceeded");
  }
}

export async function usedToday(userId: string) {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.aiUsage)
    .where(and(eq(schema.aiUsage.userId, userId), eq(schema.aiUsage.countsTowardQuota, true), gte(schema.aiUsage.createdAt, since)));
  return row?.n ?? 0;
}

export async function assertQuota(userId: string) {
  const limit = await getDailyLimit();
  const used = await usedToday(userId);
  if (used >= limit) throw new QuotaExceededError(limit);
  return { limit, used };
}

export type ChatEvent =
  | { type: "thread"; threadId: string }
  | { type: "delta"; text: string }
  | {
      type: "final";
      messageId: string;
      content: string;
      citations: Citation[];
      outcome: ChatOutcome;
      language: AnswerLanguage;
      remaining: number;
    };

/**
 * One student turn. Steps: quota → course-scoped retrieval (approved files
 * only) → relevance gate → LLM with strict grounding rules (or demo mode) →
 * citation resolution against retrieved chunks → persist → usage + analytics.
 */
export async function runChatTurn(input: {
  userId: string;
  courseId: string;
  threadId: string | null;
  question: string;
  mode: "grounded" | "general";
  languagePref: "auto" | "ar" | "en";
  emit: (e: ChatEvent) => void;
}) {
  const { limit, used } = await assertQuota(input.userId);
  const course = await db.query.courses.findFirst({ where: eq(schema.courses.id, input.courseId) });
  if (!course) throw new Error("course_not_found");
  const language = chooseAnswerLanguage(input.languagePref, input.question);

  // Thread (must belong to this user AND this course).
  let threadId = input.threadId;
  if (threadId) {
    const thread = await db.query.chatThreads.findFirst({
      where: and(
        eq(schema.chatThreads.id, threadId),
        eq(schema.chatThreads.userId, input.userId),
        eq(schema.chatThreads.courseId, input.courseId),
      ),
    });
    if (!thread) threadId = null;
  }
  if (!threadId) {
    const [t] = await db
      .insert(schema.chatThreads)
      .values({ userId: input.userId, courseId: input.courseId, title: input.question.slice(0, 80) })
      .returning();
    threadId = t.id;
  }
  input.emit({ type: "thread", threadId });

  const history = await db
    .select({ role: schema.chatMessages.role, content: schema.chatMessages.content, outcome: schema.chatMessages.outcome })
    .from(schema.chatMessages)
    .where(eq(schema.chatMessages.threadId, threadId))
    .orderBy(desc(schema.chatMessages.createdAt))
    .limit(6);
  history.reverse();

  await db.insert(schema.chatMessages).values({ threadId, role: "user", content: input.question, mode: input.mode });

  const llm = getLLM();
  const courseName = `${course.code} — ${pickName(course, "en")} / ${course.nameAr}`;
  let content = "";
  let citations: Citation[] = [];
  let outcome: ChatOutcome;
  let usage = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0 };
  let model = "none";
  let topChunk: Awaited<ReturnType<typeof retrieve>>[number] | undefined;

  if (input.mode === "general") {
    if (!llm) {
      outcome = "demo";
      content = "";
    } else {
      const res = await llm.generate({
        system: GENERAL_SYSTEM_PROMPT,
        messages: [
          ...history.map((h) => ({ role: h.role, content: h.content })),
          { role: "user", content: buildGeneralUserMessage({ courseName, question: input.question, language }) },
        ],
        maxTokens: 4000,
        onText: (t) => input.emit({ type: "delta", text: t }),
      });
      usage = res.usage;
      model = res.model;
      outcome = res.refused ? "error" : "general";
      content = res.refused ? "" : res.text.trim();
    }
  } else {
    const previousQuestion = [...history].reverse().find((h) => h.role === "user")?.content;
    const all = await retrieve(input.courseId, retrievalQuery(input.question, previousQuestion), 6);
    const evidence = relevant(all);
    topChunk = evidence[0];

    if (evidence.length === 0) {
      outcome = "not_found";
    } else if (!llm) {
      // DEMO MODE: real retrieval, no generation. Show the closest passages.
      outcome = "demo";
      citations = resolveCitations(evidence.slice(0, 3).map((_, i) => `[S${i + 1}]`).join(" "), evidence).citations;
    } else {
      // Buffer the first characters so a NOT_FOUND reply is never streamed.
      let buffer = "";
      let streaming = false;
      const res = await llm.generate({
        system: GROUNDED_SYSTEM_PROMPT,
        messages: [
          ...history
            .filter((h) => h.outcome !== "not_found" && h.outcome !== "demo")
            .map((h) => ({ role: h.role, content: h.content })),
          { role: "user", content: buildGroundedUserMessage({ courseName, question: input.question, language, chunks: evidence }) },
        ],
        maxTokens: 4000,
        onText: (t) => {
          if (streaming) return input.emit({ type: "delta", text: t });
          buffer += t;
          if (buffer.trim().length >= 12 && !buffer.trim().startsWith("NOT_FOUND")) {
            streaming = true;
            input.emit({ type: "delta", text: buffer });
          }
        },
      });
      usage = res.usage;
      model = res.model;
      if (res.refused) {
        outcome = "error";
      } else if (isNotFound(res.text)) {
        outcome = "not_found";
      } else {
        const resolved = resolveCitations(res.text, evidence);
        // An answer with no valid citation is not a grounded answer → refuse.
        if (resolved.citations.length === 0) outcome = "not_found";
        else {
          outcome = "answered";
          content = resolved.text;
          citations = resolved.citations;
        }
      }
    }
  }

  const [saved] = await db
    .insert(schema.chatMessages)
    .values({ threadId, role: "assistant", content, citations, outcome, mode: input.mode })
    .returning({ id: schema.chatMessages.id });
  await db.update(schema.chatThreads).set({ updatedAt: new Date() }).where(eq(schema.chatThreads.id, threadId));

  // Usage: every student message counts toward the daily quota (demo too, to keep behavior identical).
  await db.insert(schema.aiUsage).values({
    userId: input.userId,
    feature: "chat",
    model,
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
    cacheReadTokens: usage.cacheReadTokens,
    costMicros: model === "none" ? 0 : estimateCostMicros(model, usage),
  });

  // Pseudonymous analytics: topic only, never the question text.
  if (input.mode === "grounded") {
    await db.insert(schema.analyticsEvents).values({
      courseId: input.courseId,
      eventType: "question_topic",
      topicKey: outcome === "not_found" ? "unanswered" : topicKeyFor(topChunk),
      materialId: topChunk?.materialId ?? null,
      chapter: topChunk?.chapter ?? null,
      actorHash: actorHash(input.userId),
    });
  }

  input.emit({
    type: "final",
    messageId: saved.id,
    content,
    citations,
    outcome,
    language,
    remaining: Math.max(0, limit - used - 1),
  });
}

export async function listThreads(userId: string, courseId: string) {
  return db
    .select()
    .from(schema.chatThreads)
    .where(and(eq(schema.chatThreads.userId, userId), eq(schema.chatThreads.courseId, courseId)))
    .orderBy(desc(schema.chatThreads.updatedAt))
    .limit(30);
}

export async function getThreadMessages(userId: string, threadId: string) {
  const thread = await db.query.chatThreads.findFirst({
    where: and(eq(schema.chatThreads.id, threadId), eq(schema.chatThreads.userId, userId)),
  });
  if (!thread) return null;
  const messages = await db
    .select()
    .from(schema.chatMessages)
    .where(eq(schema.chatMessages.threadId, threadId))
    .orderBy(asc(schema.chatMessages.createdAt));
  return { thread, messages };
}
