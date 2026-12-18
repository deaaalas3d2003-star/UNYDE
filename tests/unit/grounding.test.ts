import { describe, expect, it } from "vitest";
import {
  chooseAnswerLanguage,
  detectLanguage,
  isNotFound,
  resolveCitations,
  retrievalQuery,
  topicKeyFor,
} from "@/lib/ai/grounding";
import type { RetrievedChunk } from "@/lib/rag/retrieve";

const chunk = (n: number, extra: Partial<RetrievedChunk> = {}): RetrievedChunk => ({
  chunkId: `chunk-${n}`,
  materialId: `mat-${n}`,
  materialTitle: `Lecture ${n}`,
  chapter: n,
  pageNumber: n * 10,
  locationUnit: "page",
  heading: `Heading ${n}`,
  content: `Content of chunk ${n}`,
  similarity: 0.9,
  lexical: 0,
  score: 0.9,
  ...extra,
});

describe("citation resolution (anti-fabrication)", () => {
  const chunks = [chunk(1), chunk(2), chunk(3)];

  it("maps [S#] markers to retrieved chunks and renumbers by first appearance", () => {
    const r = resolveCitations("Efficiency matters [S3]. Planning too [S1]. Again [S3].", chunks);
    expect(r.text).toBe("Efficiency matters [1]. Planning too [2]. Again [1].");
    expect(r.citations.map((c) => c.chunkId)).toEqual(["chunk-3", "chunk-1"]);
  });

  it("takes page numbers and titles ONLY from retrieved metadata", () => {
    const r = resolveCitations("Answer [S2] (see page 999)", chunks);
    expect(r.citations).toHaveLength(1);
    expect(r.citations[0]).toMatchObject({ pageNumber: 20, materialTitle: "Lecture 2", materialId: "mat-2" });
  });

  it("drops markers that point to sources that were not provided", () => {
    const r = resolveCitations("Invented [S7] and [S0] and real [S1]", chunks);
    expect(r.text).toBe("Invented  and  and real [1]");
    expect(r.citations).toHaveLength(1);
  });

  it("returns no citations when the answer cites nothing", () => {
    expect(resolveCitations("No markers here.", chunks).citations).toEqual([]);
  });

  it("collapses duplicated adjacent markers", () => {
    expect(resolveCitations("x [S1][S1] y", chunks).text).toBe("x [1] y");
  });

  it("truncates long quotes", () => {
    const r = resolveCitations("[S1]", [chunk(1, { content: "a".repeat(400) })]);
    expect(r.citations[0].quote.length).toBe(281);
  });
});

describe("refusal detection", () => {
  it.each(["NOT_FOUND", " NOT_FOUND. ", "**NOT_FOUND**", "`NOT_FOUND`"])("recognizes %j", (s) => {
    expect(isNotFound(s)).toBe(true);
  });
  it("does not treat a real answer as a refusal", () => {
    expect(isNotFound("The answer is efficiency [S1]")).toBe(false);
    expect(isNotFound("NOT_FOUND is not what happened; efficiency is [S1]")).toBe(false);
  });
});

describe("answer language", () => {
  it("answers in the language of the question", () => {
    expect(detectLanguage("ما هي وظائف الإدارة؟")).toBe("ar");
    expect(detectLanguage("What are the functions of management?")).toBe("en");
    expect(detectLanguage("ما معنى RevPAR في الفنادق؟")).toBe("ar");
    expect(detectLanguage("1234 ?")).toBe("en");
  });
  it("respects an explicit preference", () => {
    expect(chooseAnswerLanguage("en", "ما هي الإدارة؟")).toBe("en");
    expect(chooseAnswerLanguage("ar", "What is management?")).toBe("ar");
    expect(chooseAnswerLanguage("auto", "ما هي الإدارة؟")).toBe("ar");
  });
});

describe("follow-ups and analytics keys", () => {
  it("expands short follow-ups with the previous question", () => {
    expect(retrievalQuery("why?", "What is efficiency?")).toBe("What is efficiency?\nwhy?");
    expect(retrievalQuery("What are Mintzberg's managerial roles in detail?", "prev")).toBe(
      "What are Mintzberg's managerial roles in detail?",
    );
  });
  it("never uses the question text as an analytics topic", () => {
    expect(topicKeyFor(undefined)).toBe("unanswered");
    expect(topicKeyFor(chunk(2))).toBe("Ch.2 · Heading 2");
  });
});
