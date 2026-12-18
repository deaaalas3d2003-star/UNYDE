import { describe, expect, it } from "vitest";
import { chunkPages } from "@/lib/rag/chunk";

describe("chunking", () => {
  it("keeps short pages as one chunk and skips empty pages", () => {
    const chunks = chunkPages([
      { number: 1, heading: "Intro", text: "Short page." },
      { number: 2, heading: null, text: "   " },
      { number: 3, heading: null, text: "Another." },
    ]);
    expect(chunks.map((c) => [c.pageNumber, c.chunkIndex])).toEqual([
      [1, 0],
      [3, 1],
    ]);
  });

  it("never lets a chunk span two pages (citations point to one location)", () => {
    const long = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} about management.`).join(" ");
    const chunks = chunkPages([
      { number: 1, heading: "A", text: long },
      { number: 2, heading: "B", text: long },
    ]);
    expect(chunks.length).toBeGreaterThan(2);
    for (const c of chunks) {
      expect(c.content.length).toBeLessThanOrEqual(900 + 60);
      expect(c.heading).toBe(c.pageNumber === 1 ? "A" : "B");
    }
    expect(new Set(chunks.map((c) => c.chunkIndex)).size).toBe(chunks.length);
  });

  it("splits Arabic text on Arabic punctuation", () => {
    const ar = Array.from({ length: 50 }, (_, i) => `هذه الجملة رقم ${i} عن التخطيط؟`).join(" ");
    const chunks = chunkPages([{ number: 1, heading: null, text: ar }]);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.content.trim().length > 0)).toBe(true);
  });

  it("loses no content: every sentence appears in some chunk", () => {
    const sentences = Array.from({ length: 80 }, (_, i) => `Fact ${i} is important.`);
    const chunks = chunkPages([{ number: 7, heading: null, text: sentences.join(" ") }]);
    const all = chunks.map((c) => c.content).join(" ");
    for (const s of sentences) expect(all).toContain(s);
  });
});
