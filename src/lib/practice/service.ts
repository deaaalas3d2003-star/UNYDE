import "server-only";
import { and, desc, eq, isNull, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";

/** Questions a student may practise: approved course questions + their own AI-generated ones. */
function visibleTo(courseId: string, userId: string) {
  return and(
    eq(schema.practiceQuestions.courseId, courseId),
    eq(schema.practiceQuestions.status, "approved"),
    or(isNull(schema.practiceQuestions.ownerId), eq(schema.practiceQuestions.ownerId, userId)),
  );
}

/** Public view of a question — never includes the answer or explanation. */
export async function listPracticeQuestions(courseId: string, userId: string) {
  return db
    .select({
      id: schema.practiceQuestions.id,
      type: schema.practiceQuestions.type,
      difficulty: schema.practiceQuestions.difficulty,
      chapter: schema.practiceQuestions.chapter,
      prompt: schema.practiceQuestions.prompt,
      options: schema.practiceQuestions.options,
      source: schema.practiceQuestions.source,
      sourceLabel: schema.practiceQuestions.sourceLabel,
      mine: sql<boolean>`${schema.practiceQuestions.ownerId} = ${userId}`,
    })
    .from(schema.practiceQuestions)
    .where(visibleTo(courseId, userId))
    .orderBy(schema.practiceQuestions.chapter, schema.practiceQuestions.createdAt);
}

export async function getQuestionForUser(questionId: string, userId: string) {
  const q = await db.query.practiceQuestions.findFirst({ where: eq(schema.practiceQuestions.id, questionId) });
  if (!q || q.status !== "approved" || (q.ownerId && q.ownerId !== userId)) return null;
  return q;
}

const norm = (s: string) =>
  s
    .toLocaleLowerCase()
    .normalize("NFKC")
    .replace(/[\u064B-\u0652]/g, "") // Arabic diacritics
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Objective grading for MCQ / true-false. Short answers return null (self-assessed). */
export function gradeObjective(q: { type: string; correctAnswer: string; options: string[] | null }, answer: string): boolean | null {
  if (q.type === "mcq") return answer === q.correctAnswer;
  if (q.type === "true_false") return answer === q.correctAnswer;
  if (q.type === "short" && norm(answer) && norm(answer) === norm(q.correctAnswer)) return true;
  return null;
}

export async function practiceStats(courseId: string, userId: string) {
  const [row] = await db
    .select({
      attempts: sql<number>`count(*)::int`,
      correct: sql<number>`count(*) filter (where ${schema.practiceAttempts.isCorrect})::int`,
      questions: sql<number>`count(distinct ${schema.practiceAttempts.questionId})::int`,
    })
    .from(schema.practiceAttempts)
    .where(and(eq(schema.practiceAttempts.courseId, courseId), eq(schema.practiceAttempts.userId, userId)));
  const recent = await db
    .select({
      id: schema.practiceAttempts.id,
      isCorrect: schema.practiceAttempts.isCorrect,
      createdAt: schema.practiceAttempts.createdAt,
      prompt: schema.practiceQuestions.prompt,
      chapter: schema.practiceQuestions.chapter,
    })
    .from(schema.practiceAttempts)
    .innerJoin(schema.practiceQuestions, eq(schema.practiceQuestions.id, schema.practiceAttempts.questionId))
    .where(and(eq(schema.practiceAttempts.courseId, courseId), eq(schema.practiceAttempts.userId, userId)))
    .orderBy(desc(schema.practiceAttempts.createdAt))
    .limit(10);
  // Weakest chapters: lowest accuracy with at least 2 attempts.
  const byChapter = await db
    .select({
      chapter: schema.practiceQuestions.chapter,
      attempts: sql<number>`count(*)::int`,
      correct: sql<number>`count(*) filter (where ${schema.practiceAttempts.isCorrect})::int`,
    })
    .from(schema.practiceAttempts)
    .innerJoin(schema.practiceQuestions, eq(schema.practiceQuestions.id, schema.practiceAttempts.questionId))
    .where(and(eq(schema.practiceAttempts.courseId, courseId), eq(schema.practiceAttempts.userId, userId)))
    .groupBy(schema.practiceQuestions.chapter);
  return { ...(row ?? { attempts: 0, correct: 0, questions: 0 }), recent, byChapter };
}
