import "server-only";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { Citation } from "@/db/schema";
import { estimateCostMicros, getLLM } from "./provider";
import { assertQuota } from "./chat";

export const PRACTICE_SYSTEM_PROMPT = `You write practice questions for university students using ONLY the numbered source excerpts you are given.

Rules:
- Every question must be answerable from a single excerpt. Put that excerpt's id (e.g. "S2") in "source".
- Never use outside knowledge, never invent facts, numbers, names or page references.
- "mcq": exactly 4 options, "answer" is the 0-based index of the correct option as a string.
- "true_false": no options, "answer" is "true" or "false".
- "short": no options, "answer" is a short model answer (a few words).
- "explanation" explains why the answer is correct, citing the excerpt's content.
- Write the questions in the requested language even if the excerpts are in another language.
- Reply with a JSON array only, no prose, no code fences.`;

const item = z.object({
  type: z.enum(["mcq", "true_false", "short"]),
  difficulty: z.enum(["easy", "medium", "hard"]).catch("medium"),
  prompt: z.string().min(5).max(600),
  options: z.array(z.string().min(1).max(200)).optional().nullable(),
  answer: z.string().min(1).max(300),
  explanation: z.string().min(5).max(1200),
  source: z.string().regex(/^S\d{1,2}$/),
});

type Chunk = {
  chunkId: string;
  materialId: string;
  materialTitle: string;
  pageNumber: number;
  locationUnit: Citation["locationUnit"];
  chapter: number | null;
  content: string;
};

/** Random chunks from APPROVED + SHARED + extracted materials of this course (same boundary as retrieval). */
async function sampleChunks(courseId: string, chapter: number | null, n: number): Promise<Chunk[]> {
  const rows = await db.execute(sql`
    SELECT c.id AS "chunkId", c.material_id AS "materialId", m.title AS "materialTitle",
           c.page_number AS "pageNumber", c.location_unit AS "locationUnit", m.chapter, c.content
    FROM ${schema.documentChunks} c
    JOIN ${schema.materials} m ON m.id = c.material_id
    WHERE c.course_id = ${courseId}
      AND m.course_id = ${courseId}
      AND m.status = 'approved' AND m.visibility = 'shared' AND m.extraction_status = 'ready'
      AND length(c.content) > 200
      ${chapter != null ? sql`AND m.chapter = ${chapter}` : sql``}
    ORDER BY random()
    LIMIT ${n}`);
  return rows as unknown as Chunk[];
}

export class PracticeGenerationError extends Error {
  constructor(public code: "no_ai" | "no_material" | "failed") {
    super(code);
  }
}

/**
 * Generate practice questions grounded in approved course files. Questions are
 * private to the student who generated them, labeled "AI-generated", and each
 * one carries a citation rebuilt from the excerpt it was based on.
 */
export async function generatePracticeQuestions(input: {
  userId: string;
  courseId: string;
  chapter: number | null;
  count: number;
  language: "ar" | "en";
}) {
  const llm = getLLM();
  if (!llm) throw new PracticeGenerationError("no_ai");
  await assertQuota(input.userId);
  const chunks = await sampleChunks(input.courseId, input.chapter, 6);
  if (chunks.length === 0) throw new PracticeGenerationError("no_material");

  const sources = chunks
    .map((c, i) => `<source id="S${i + 1}" document="${c.materialTitle.replace(/"/g, "'")}" location="${c.locationUnit} ${c.pageNumber}">\n${c.content}\n</source>`)
    .join("\n\n");
  const res = await llm.generate({
    system: PRACTICE_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `${sources}\n\nWrite ${input.count} varied practice questions (mix of mcq, true_false and short) in ${input.language === "ar" ? "Arabic" : "English"}.`,
      },
    ],
    maxTokens: 6000,
  });

  await db.insert(schema.aiUsage).values({
    userId: input.userId,
    feature: "practice_generation",
    model: res.model,
    inputTokens: res.usage.inputTokens,
    outputTokens: res.usage.outputTokens,
    cacheReadTokens: res.usage.cacheReadTokens,
    costMicros: estimateCostMicros(res.model, res.usage),
  });
  if (res.refused) throw new PracticeGenerationError("failed");

  const start = res.text.indexOf("[");
  const end = res.text.lastIndexOf("]");
  let raw: unknown = [];
  try {
    raw = JSON.parse(res.text.slice(start, end + 1));
  } catch {
    throw new PracticeGenerationError("failed");
  }
  const parsed = Array.isArray(raw) ? raw.map((r) => item.safeParse(r)).filter((r) => r.success).map((r) => r.data) : [];
  const valid = parsed.filter((q) => {
    const idx = Number(q.source.slice(1)) - 1;
    if (idx < 0 || idx >= chunks.length) return false; // invalid source → drop (never fabricate a citation)
    if (q.type === "mcq") return q.options?.length === 4 && /^[0-3]$/.test(q.answer);
    if (q.type === "true_false") return q.answer === "true" || q.answer === "false";
    return true;
  });
  if (valid.length === 0) throw new PracticeGenerationError("failed");

  const rows = valid.slice(0, input.count).map((q) => {
    const c = chunks[Number(q.source.slice(1)) - 1];
    const citation: Citation = {
      chunkId: c.chunkId,
      materialId: c.materialId,
      materialTitle: c.materialTitle,
      pageNumber: c.pageNumber,
      locationUnit: c.locationUnit,
      quote: c.content.length > 280 ? `${c.content.slice(0, 280)}…` : c.content,
    };
    return {
      courseId: input.courseId,
      materialId: c.materialId,
      chapter: c.chapter,
      type: q.type,
      difficulty: q.difficulty,
      language: input.language,
      prompt: q.prompt,
      options: q.type === "mcq" ? q.options! : null,
      correctAnswer: q.answer,
      explanation: q.explanation,
      citations: [citation],
      source: "ai_generated" as const,
      status: "approved" as const,
      ownerId: input.userId,
      createdBy: input.userId,
    };
  });
  return db.insert(schema.practiceQuestions).values(rows).returning({ id: schema.practiceQuestions.id });
}
