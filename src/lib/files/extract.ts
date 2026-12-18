import "server-only";
import JSZip from "jszip";
import mammoth from "mammoth";
import type { MaterialFileType } from "./validate";

export type ExtractedPage = { number: number; heading: string | null; text: string };
export type Extraction = { unit: "page" | "slide" | "section"; pages: ExtractedPage[] };

export class ExtractionError extends Error {
  constructor(public code: "no_text" | "parse_failed", detail?: string) {
    super(detail ?? code);
  }
}

const decodeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&");

const normalize = (s: string) =>
  s
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

async function extractPdf(buf: Buffer): Promise<Extraction> {
  const { getDocumentProxy, extractText } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  const { text } = await extractText(pdf, { mergePages: false });
  return {
    unit: "page",
    pages: text.map((t, i) => {
      const clean = normalize(t);
      return { number: i + 1, heading: clean.split("\n")[0]?.slice(0, 120) || null, text: clean };
    }),
  };
}

async function extractPptx(buf: Buffer): Promise<Extraction> {
  const zip = await JSZip.loadAsync(buf);
  const slides = Object.keys(zip.files)
    .map((name) => ({ name, m: /^ppt\/slides\/slide(\d+)\.xml$/.exec(name) }))
    .filter((x): x is { name: string; m: RegExpExecArray } => x.m !== null)
    .sort((a, b) => Number(a.m[1]) - Number(b.m[1]));

  const pages: ExtractedPage[] = [];
  for (const [index, s] of slides.entries()) {
    const xml = await zip.file(s.name)!.async("string");
    const paragraphs = xml
      .split(/<\/a:p>/)
      .map((p) => [...p.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map((m) => decodeXml(m[1])).join(""))
      .map((p) => p.trim())
      .filter(Boolean);
    pages.push({ number: index + 1, heading: paragraphs[0]?.slice(0, 120) ?? null, text: normalize(paragraphs.join("\n")) });
  }
  return { unit: "slide", pages };
}

async function extractDocx(buf: Buffer): Promise<Extraction> {
  const { value: html } = await mammoth.convertToHtml({ buffer: buf });
  // Split into sections at h1/h2 headings; DOCX has no fixed pages.
  const parts = html.split(/(?=<h[12][^>]*>)/);
  const pages: ExtractedPage[] = [];
  for (const part of parts) {
    const heading = /<h[12][^>]*>([\s\S]*?)<\/h[12]>/.exec(part)?.[1];
    const text = normalize(
      decodeXml(
        part
          .replace(/<\/(p|h\d|li|tr)>/g, "\n")
          .replace(/<br\s*\/?>/g, "\n")
          .replace(/<[^>]+>/g, ""),
      ),
    );
    if (!text) continue;
    pages.push({
      number: pages.length + 1,
      heading: heading ? decodeXml(heading.replace(/<[^>]+>/g, "")).trim().slice(0, 120) : null,
      text,
    });
  }
  return { unit: "section", pages };
}

function extractTxt(buf: Buffer): Extraction {
  const text = normalize(buf.toString("utf8"));
  // Sections split at markdown-style headings, else ~2,000-char blocks on paragraph boundaries.
  const blocks = /^#{1,3} /m.test(text) ? text.split(/\n(?=#{1,3} )/) : text.split(/\n\n+/);
  const pages: ExtractedPage[] = [];
  let current = "";
  const flush = () => {
    if (!current.trim()) return;
    const firstLine = current.trim().split("\n")[0];
    pages.push({
      number: pages.length + 1,
      heading: firstLine.replace(/^#{1,3} /, "").slice(0, 120),
      text: current.trim().replace(/^#{1,3} /gm, ""),
    });
    current = "";
  };
  for (const block of blocks) {
    if (/^#{1,3} /.test(block)) {
      flush();
      current = block;
      flush();
    } else {
      if (current.length + block.length > 2000) flush();
      current += (current ? "\n\n" : "") + block;
    }
  }
  flush();
  return { unit: "section", pages };
}

export async function extractText(type: MaterialFileType, buf: Buffer): Promise<Extraction> {
  let result: Extraction;
  try {
    if (type === "pdf") result = await extractPdf(buf);
    else if (type === "pptx") result = await extractPptx(buf);
    else if (type === "docx") result = await extractDocx(buf);
    else result = extractTxt(buf);
  } catch (err) {
    throw new ExtractionError("parse_failed", err instanceof Error ? err.message : undefined);
  }
  const total = result.pages.reduce((n, p) => n + p.text.replace(/\s/g, "").length, 0);
  // Scanned PDFs have no text layer. OCR is planned for a later version (PDR §11).
  if (total < 20) throw new ExtractionError("no_text");
  return result;
}
