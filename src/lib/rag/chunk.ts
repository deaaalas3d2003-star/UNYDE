export type Chunk = { pageNumber: number; heading: string | null; content: string; chunkIndex: number };

/**
 * Splits extracted pages into retrieval chunks. Chunks NEVER span two pages
 * or slides, so every citation points at exactly one real location.
 */
export function chunkPages(
  pages: { number: number; heading: string | null; text: string }[],
  opts = { target: 900, overlap: 150 },
): Chunk[] {
  const chunks: Chunk[] = [];
  for (const page of pages) {
    const text = page.text.trim();
    if (!text) continue;
    if (text.length <= opts.target) {
      chunks.push({ pageNumber: page.number, heading: page.heading, content: text, chunkIndex: chunks.length });
      continue;
    }
    const sentences = text.match(/[^.!?؟\n]+[.!?؟]?[\s\n]*/g) ?? [text];
    let current = "";
    for (const s of sentences) {
      if (current.length + s.length > opts.target && current.length > 0) {
        chunks.push({ pageNumber: page.number, heading: page.heading, content: current.trim(), chunkIndex: chunks.length });
        current = current.slice(Math.max(0, current.length - opts.overlap));
        // start overlap at a word boundary
        current = current.slice(current.indexOf(" ") + 1);
      }
      current += s;
    }
    if (current.trim()) {
      chunks.push({ pageNumber: page.number, heading: page.heading, content: current.trim(), chunkIndex: chunks.length });
    }
  }
  return chunks;
}
