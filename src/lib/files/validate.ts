import "server-only";
import { createHash } from "node:crypto";
import JSZip from "jszip";

export type MaterialFileType = "pdf" | "pptx" | "docx" | "txt";
export type TranscriptFileType = "pdf" | "png" | "jpg";

export const MATERIAL_MIME: Record<MaterialFileType, string> = {
  pdf: "application/pdf",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain; charset=utf-8",
};
export const TRANSCRIPT_MIME: Record<TranscriptFileType, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
};

export class FileRejected extends Error {
  constructor(public reason: "too_large" | "empty" | "bad_type" | "mismatch" | "macro" | "zip_bomb" | "corrupt") {
    super(reason);
  }
}

const MAX_UNZIPPED = 200 * 1024 * 1024;

function extOf(filename: string) {
  const m = /\.([a-z0-9]+)$/i.exec(filename);
  const ext = m?.[1].toLowerCase() ?? "";
  return ext === "jpeg" ? "jpg" : ext;
}

const startsWith = (buf: Buffer, sig: number[]) => sig.every((b, i) => buf[i] === b);

async function inspectOoxml(buf: Buffer, expected: "pptx" | "docx") {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(buf);
  } catch {
    throw new FileRejected("corrupt");
  }
  let total = 0;
  zip.forEach((_p, f) => {
    // @ts-expect-error — jszip exposes uncompressed size on the internal _data object
    total += f._data?.uncompressedSize ?? 0;
  });
  if (total > MAX_UNZIPPED) throw new FileRejected("zip_bomb");
  const ct = await zip.file("[Content_Types].xml")?.async("string");
  if (!ct) throw new FileRejected("corrupt");
  if (/macroEnabled|vbaProject/i.test(ct) || zip.file(/vbaProject\.bin$/i).length > 0) {
    throw new FileRejected("macro");
  }
  const marker = expected === "pptx" ? "ppt/presentation.xml" : "word/document.xml";
  if (!zip.file(marker)) throw new FileRejected("mismatch");
}

function isCleanUtf8Text(buf: Buffer) {
  if (buf.includes(0)) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(buf);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates an uploaded learning material: size, extension allow-list, real
 * file signature (magic bytes) matching the extension, and OOXML safety
 * (no macros, no zip bombs). The browser-provided MIME type is ignored.
 */
export async function validateMaterialFile(filename: string, buf: Buffer, maxBytes: number) {
  if (buf.length === 0) throw new FileRejected("empty");
  if (buf.length > maxBytes) throw new FileRejected("too_large");
  const ext = extOf(filename);
  if (!["pdf", "pptx", "docx", "txt"].includes(ext)) throw new FileRejected("bad_type");
  const type = ext as MaterialFileType;

  if (type === "pdf" && !startsWith(buf, [0x25, 0x50, 0x44, 0x46, 0x2d])) throw new FileRejected("mismatch");
  if (type === "pptx" || type === "docx") {
    if (!startsWith(buf, [0x50, 0x4b, 0x03, 0x04])) throw new FileRejected("mismatch");
    await inspectOoxml(buf, type);
  }
  if (type === "txt" && !isCleanUtf8Text(buf)) throw new FileRejected("mismatch");

  return { type, mime: MATERIAL_MIME[type], sha256: createHash("sha256").update(buf).digest("hex") };
}

export function validateTranscriptFile(filename: string, buf: Buffer, maxBytes: number) {
  if (buf.length === 0) throw new FileRejected("empty");
  if (buf.length > maxBytes) throw new FileRejected("too_large");
  const ext = extOf(filename);
  const checks: Record<TranscriptFileType, number[]> = {
    pdf: [0x25, 0x50, 0x44, 0x46, 0x2d],
    png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    jpg: [0xff, 0xd8, 0xff],
  };
  if (!(ext in checks)) throw new FileRejected("bad_type");
  const type = ext as TranscriptFileType;
  if (!startsWith(buf, checks[type])) throw new FileRejected("mismatch");
  return { type, mime: TRANSCRIPT_MIME[type] };
}
