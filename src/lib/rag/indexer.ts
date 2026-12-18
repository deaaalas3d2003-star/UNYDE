import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { chunkPages } from "./chunk";
import { embedPassages } from "./embeddings";

/**
 * (Re)builds the retrieval index for one material. Only APPROVED + SHARED
 * materials with successful extraction are ever indexed.
 */
export async function indexMaterial(materialId: string) {
  const material = await db.query.materials.findFirst({ where: eq(schema.materials.id, materialId) });
  if (!material) throw new Error("material not found");
  await db.delete(schema.documentChunks).where(eq(schema.documentChunks.materialId, materialId));
  if (material.status !== "approved" || material.visibility !== "shared" || material.extractionStatus !== "ready") {
    await db.update(schema.materials).set({ indexedAt: null }).where(eq(schema.materials.id, materialId));
    return { indexed: 0 };
  }
  const pages = await db
    .select()
    .from(schema.materialPages)
    .where(eq(schema.materialPages.materialId, materialId))
    .orderBy(asc(schema.materialPages.pageNumber));
  const chunks = chunkPages(pages.map((p) => ({ number: p.pageNumber, heading: p.heading, text: p.text })));
  const vectors = await embedPassages(
    chunks.map((c) => `${material.title}${c.heading ? ` — ${c.heading}` : ""}\n${c.content}`),
  );
  if (chunks.length > 0) {
    await db.insert(schema.documentChunks).values(
      chunks.map((c, i) => ({
        materialId,
        courseId: material.courseId,
        chunkIndex: c.chunkIndex,
        pageNumber: c.pageNumber,
        locationUnit: material.locationUnit ?? "page",
        heading: c.heading,
        content: c.content,
        embedding: vectors[i],
      })),
    );
  }
  await db.update(schema.materials).set({ indexedAt: new Date() }).where(eq(schema.materials.id, materialId));
  return { indexed: chunks.length };
}

export async function unindexMaterial(materialId: string) {
  await db.delete(schema.documentChunks).where(eq(schema.documentChunks.materialId, materialId));
  await db
    .update(schema.materials)
    .set({ indexedAt: null })
    .where(and(eq(schema.materials.id, materialId)));
}
