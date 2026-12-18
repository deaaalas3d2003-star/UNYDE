"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { assertUser } from "@/lib/session";
import { canAccessCourse } from "@/lib/academic/queries";
import { getQuestionForUser, gradeObjective } from "@/lib/practice/service";
import { generatePracticeQuestions, PracticeGenerationError } from "@/lib/ai/practice-gen";
import { QuotaExceededError } from "@/lib/ai/chat";
import { rateLimit } from "@/lib/rate-limit";
import { actorHash } from "@/lib/storage";
import type { Citation } from "@/db/schema";

export type CheckResult =
  | { ok: false; error: string }
  | {
      ok: true;
      /** null = short answer: the student compares with the model answer and self-assesses. */
      correct: boolean | null;
      correctAnswer: string;
      explanation: string;
      citations: Citation[];
    };

async function record(userId: string, q: { id: string; courseId: string; chapter: number | null }, answer: string, isCorrect: boolean) {
  await db.insert(schema.practiceAttempts).values({ userId, questionId: q.id, courseId: q.courseId, answer: answer.slice(0, 500), isCorrect });
  await db.insert(schema.analyticsEvents).values({
    courseId: q.courseId,
    eventType: "practice_answer",
    topicKey: q.chapter ? `Ch.${q.chapter}` : "general",
    chapter: q.chapter,
    correct: isCorrect,
    actorHash: actorHash(userId),
  });
}

/** The answer is revealed only after the student submits one. Grading happens on the server. */
export async function checkAnswerAction(questionId: string, answer: string): Promise<CheckResult> {
  const user = await assertUser(["student"]);
  if (!z.uuid().safeParse(questionId).success || typeof answer !== "string" || !answer.trim() || answer.length > 1000) return { ok: false, error: "invalid" };
  const q = await getQuestionForUser(questionId, user.id);
  if (!q || !(await canAccessCourse(user, q.courseId))) return { ok: false, error: "forbidden" };
  const correct = gradeObjective(q, answer.trim());
  if (correct !== null) await record(user.id, q, answer, correct);
  revalidatePath(`/courses/${q.courseId}/practice`);
  return { ok: true, correct, correctAnswer: q.correctAnswer, explanation: q.explanation, citations: q.citations };
}

/** Short answers: after seeing the model answer, the student marks whether they got it. */
export async function selfAssessAction(questionId: string, answer: string, correct: boolean) {
  const user = await assertUser(["student"]);
  if (!z.uuid().safeParse(questionId).success) return { ok: false };
  const q = await getQuestionForUser(questionId, user.id);
  if (!q || q.type !== "short" || !(await canAccessCourse(user, q.courseId))) return { ok: false };
  await record(user.id, q, String(answer ?? ""), Boolean(correct));
  revalidatePath(`/courses/${q.courseId}/practice`);
  return { ok: true };
}

const genSchema = z.object({
  courseId: z.uuid(),
  chapter: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(1).max(99).nullable()),
  language: z.enum(["ar", "en"]),
});

export async function generateQuestionsAction(input: { courseId: string; chapter: string | null; language: "ar" | "en" }) {
  const user = await assertUser(["student"]);
  const parsed = genSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "invalid" };
  if (!(await canAccessCourse(user, parsed.data.courseId))) return { ok: false as const, error: "forbidden" };
  if (!(await rateLimit(`practice-gen:${user.id}`, 5, 3600))) return { ok: false as const, error: "rateLimited" };
  try {
    const rows = await generatePracticeQuestions({ userId: user.id, courseId: parsed.data.courseId, chapter: parsed.data.chapter, count: 5, language: parsed.data.language });
    revalidatePath(`/courses/${parsed.data.courseId}/practice`);
    return { ok: true as const, count: rows.length };
  } catch (err) {
    if (err instanceof PracticeGenerationError) return { ok: false as const, error: err.code };
    if (err instanceof QuotaExceededError) return { ok: false as const, error: "quota" };
    console.error("practice generation failed", err);
    return { ok: false as const, error: "failed" };
  }
}
