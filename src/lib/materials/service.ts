import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { env } from "@/lib/env";
import { putFile, deleteFile } from "@/lib/storage";
import { validateMaterialFile } from "@/lib/files/validate";
import { extractText, ExtractionError } from "@/lib/files/extract";
import { scanBuffer } from "@/lib/files/scan";
import { indexMaterial, unindexMaterial } from "@/lib/rag/indexer";
import { recordModeration } from "@/lib/audit";

export type NewMaterialInput = {
  courseId: string;
  uploaderId: string;
  filename: string;
  data: Buffer;
  title: string;
  description?: string | null;
  kind: (typeof schema.materialKindEnum.enumValues)[number];
  chapter?: number | null;
  lectureNumber?: number | null;
  semesterLabel?: string | null;
  academicYear?: string | null;
  examType?: string | null;
  visibility: "shared" | "private";
  rightsDeclaration: boolean;
  isDemo?: boolean;
};

/**
 * Upload pipeline: validate → malware scan → private storage → extract text →
 * record metadata with status "pending". Nothing uploaded here is visible to
 * other students or used by the AI until an administrator approves it.
 * Private notes stay private (visible to their owner only, never indexed).
 */
export async function createMaterial(input: NewMaterialInput) {
  const maxBytes = env.MAX_UPLOAD_MB * 1024 * 1024;
  const file = await validateMaterialFile(input.filename, input.data, maxBytes);
  const scan = await scanBuffer(input.data);
  if (scan === "infected") throw new Error("infected");

  const storageKey = await putFile("materials", input.data, file.type);
  let pages: { number: number; heading: string | null; text: string }[] = [];
  let unit: "page" | "slide" | "section" = file.type === "pptx" ? "slide" : file.type === "pdf" ? "page" : "section";
  let extractionStatus: "ready" | "failed" = "ready";
  let extractionError: string | null = null;
  try {
    const extracted = await extractText(file.type, input.data);
    pages = extracted.pages;
    unit = extracted.unit;
  } catch (err) {
    extractionStatus = "failed";
    extractionError = err instanceof ExtractionError ? err.code : "parse_failed";
  }

  const [material] = await db
    .insert(schema.materials)
    .values({
      courseId: input.courseId,
      uploaderId: input.uploaderId,
      title: input.title,
      description: input.description ?? null,
      kind: input.kind,
      chapter: input.chapter ?? null,
      lectureNumber: input.lectureNumber ?? null,
      semesterLabel: input.semesterLabel ?? null,
      academicYear: input.academicYear ?? null,
      examType: input.examType ?? null,
      visibility: input.visibility,
      status: input.visibility === "private" ? "approved" : "pending",
      storageKey,
      originalFilename: input.filename.slice(0, 200),
      fileType: file.type,
      mimeType: file.mime,
      sizeBytes: input.data.length,
      sha256: file.sha256,
      pageCount: pages.length || null,
      locationUnit: unit,
      extractionStatus,
      extractionError,
      scanStatus: scan,
      rightsDeclaration: input.rightsDeclaration,
      isDemo: input.isDemo ?? false,
    })
    .returning();

  if (pages.length > 0) {
    await db.insert(schema.materialPages).values(
      pages.map((p) => ({ materialId: material.id, pageNumber: p.number, heading: p.heading, text: p.text })),
    );
  }
  return material;
}

export async function setMaterialStatus(
  materialId: string,
  status: "approved" | "rejected" | "removed",
  actorId: string,
  note?: string | null,
) {
  const [material] = await db
    .update(schema.materials)
    .set({ status, reviewedBy: actorId, reviewedAt: new Date(), reviewNote: note ?? null })
    .where(eq(schema.materials.id, materialId))
    .returning();
  if (!material) throw new Error("not_found");
  // Retrieval also filters by status, but we remove chunks too (defence in depth).
  if (status === "approved") await indexMaterial(materialId);
  else await unindexMaterial(materialId);
  await recordModeration({ actorId, targetType: "material", targetId: materialId, action: status, note });
  return material;
}

/** Owner deletes their own private note, or admin hard-deletes. */
export async function deleteMaterialFile(materialId: string) {
  const material = await db.query.materials.findFirst({ where: eq(schema.materials.id, materialId) });
  if (!material) return;
  await unindexMaterial(materialId);
  await db.delete(schema.materials).where(eq(schema.materials.id, materialId));
  await deleteFile(material.storageKey);
}
