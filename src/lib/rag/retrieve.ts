import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { embedQuery } from "./embeddings";

export type RetrievedChunk = {
  chunkId: string;
  materialId: string;
  materialTitle: string;
  chapter: number | null;
  pageNumber: number;
  locationUnit: "page" | "slide" | "section";
  heading: string | null;
  content: string;
  similarity: number;
  lexical: number;
  score: number;
};

/**
 * Minimum combined score for a chunk to count as candidate evidence (a coarse
 * gate that saves an LLM call for clearly unrelated questions). The final
 * grounding decision is made by the model, which must cite sources or answer
 * NOT_FOUND. Calibrated for multilingual-e5-small (cosine similarities
 * cluster high, ~0.65–0.9) and checked by tests/integration/rag.test.ts.
 */
export const RELEVANCE_THRESHOLD = 0.785;

/**
 * Course-scoped hybrid retrieval. The WHERE clause is the security boundary:
 * only chunks of APPROVED, SHARED, successfully extracted materials that
 * belong to THIS course are ever considered. Pending, rejected, removed,
 * private and other-course content can never be returned.
 */
export async function retrieve(courseId: string, query: string, k = 6): Promise<RetrievedChunk[]> {
  const vec = `[${(await embedQuery(query)).join(",")}]`;
  const rows = await db.execute<{
    chunk_id: string;
    material_id: string;
    title: string;
    chapter: number | null;
    page_number: number;
    location_unit: string;
    heading: string | null;
    content: string;
    similarity: number;
    lexical: number;
  }>(sql`
    WITH scoped AS MATERIALIZED (
      SELECT c.id, c.material_id, c.page_number, c.location_unit, c.heading, c.content, c.embedding,
             m.title, m.chapter
      FROM document_chunks c
      JOIN materials m ON m.id = c.material_id
      WHERE c.course_id = ${courseId}
        AND m.course_id = ${courseId}
        AND m.status = 'approved'
        AND m.visibility = 'shared'
        AND m.extraction_status = 'ready'
    )
    SELECT id AS chunk_id, material_id, title, chapter, page_number, location_unit, heading, content,
           1 - (embedding <=> ${vec}::vector) AS similarity,
           ts_rank_cd(to_tsvector('simple', content), plainto_tsquery('simple', ${query})) AS lexical
    FROM scoped
    ORDER BY embedding <=> ${vec}::vector
    LIMIT 24
  `);

  return rows
    .map((r) => {
      const similarity = Number(r.similarity);
      const lexical = Number(r.lexical);
      return {
        chunkId: r.chunk_id,
        materialId: r.material_id,
        materialTitle: r.title,
        chapter: r.chapter,
        pageNumber: r.page_number,
        locationUnit: r.location_unit as RetrievedChunk["locationUnit"],
        heading: r.heading,
        content: r.content,
        similarity,
        lexical,
        // Small lexical boost helps exact terms (codes, formulas) without
        // letting keyword overlap alone pass the relevance threshold.
        score: similarity + Math.min(lexical, 1) * 0.03,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

export function relevant(chunks: RetrievedChunk[], threshold = RELEVANCE_THRESHOLD) {
  return chunks.filter((c) => c.score >= threshold);
}
